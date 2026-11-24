import os
import base64
import hashlib
from typing import Tuple, Dict, Any
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag
from app.core.config import settings

class EncryptionError(Exception):
    """Base exception for encryption/decryption failures."""
    pass

class IntegrityVerificationError(EncryptionError):
    """Raised when ciphertext or authentication tag fails verification."""
    pass

class KeyManagementError(EncryptionError):
    """Raised when KEK or DEK unwrapping fails."""
    pass

class EnvelopeEncryptionService:
    """
    AES-256-GCM Authenticated Encryption with Envelope Key Management.
    
    Architecture:
    1. DEK (Data Encryption Key): Cryptographically secure 256-bit (32-byte) key generated per file.
    2. Nonce: Cryptographically secure unique 96-bit (12-byte) number per file.
    3. AES-256-GCM: Authenticated encryption providing confidentiality and integrity with a 128-bit tag.
    4. KEK (Key Encryption Key): 256-bit master key held in environment variables, never written to DB.
    5. Envelope Wrapping: DEK is wrapped using the master KEK with AES-256-GCM and stored as wrapped_dek.
    """

    def __init__(self, master_kek_b64: str = None):
        key_str = master_kek_b64 or settings.MASTER_KEK
        try:
            self._master_kek = base64.b64decode(key_str)
            if len(self._master_kek) != 32:
                raise ValueError("Master KEK must be exactly 32 bytes (256 bits).")
        except Exception as e:
            raise KeyManagementError(f"Failed to load Master Key Encryption Key: {str(e)}")

    def _wrap_dek(self, dek: bytes) -> str:
        """Wraps (encrypts) the DEK using the Master KEK with AES-256-GCM."""
        wrap_nonce = os.urandom(12)  # 96-bit nonce for DEK wrapping
        aesgcm = AESGCM(self._master_kek)
        wrapped_ciphertext = aesgcm.encrypt(wrap_nonce, dek, associated_data=b"DEK_ENVELOPE_WRAP")
        # Prepend wrap_nonce (12 bytes) to wrapped_ciphertext
        payload = wrap_nonce + wrapped_ciphertext
        return base64.b64encode(payload).decode('utf-8')

    def _unwrap_dek(self, wrapped_dek_b64: str) -> bytes:
        """Unwraps (decrypts) the DEK using the Master KEK."""
        try:
            payload = base64.b64decode(wrapped_dek_b64)
            if len(payload) < 28:  # 12 bytes nonce + 16 bytes tag + min DEK
                raise ValueError("Invalid wrapped DEK payload length.")
            wrap_nonce = payload[:12]
            wrapped_ciphertext = payload[12:]
            aesgcm = AESGCM(self._master_kek)
            dek = aesgcm.decrypt(wrap_nonce, wrapped_ciphertext, associated_data=b"DEK_ENVELOPE_WRAP")
            if len(dek) != 32:
                raise ValueError("Unwrapped DEK is not 256 bits.")
            return dek
        except (InvalidTag, Exception) as e:
            raise KeyManagementError(f"DEK unwrap failed or key was compromised: {str(e)}")

    def encrypt_data(self, plaintext: bytes, original_filename: str) -> Dict[str, Any]:
        """
        Encrypts raw bytes using a freshly generated DEK and AES-256-GCM.
        
        Returns:
            Dictionary containing:
            - ciphertext: bytes (raw encrypted payload without the tag)
            - tag_b64: base64-encoded 128-bit authentication tag
            - nonce_b64: base64-encoded 96-bit nonce
            - wrapped_dek_b64: base64-encoded wrapped DEK
            - plaintext_hash_sha256: hex SHA-256 of plaintext
            - ciphertext_hash_sha256: hex SHA-256 of ciphertext
            - algorithm: "AES-256-GCM"
        """
        # 1. Calculate plaintext SHA-256 hash for integrity auditing
        plaintext_hash = hashlib.sha256(plaintext).hexdigest()

        # 2. Generate cryptographically secure 256-bit DEK
        dek = os.urandom(32)

        # 3. Generate unique 96-bit nonce
        nonce = os.urandom(12)

        # 4. Encrypt with AES-256-GCM
        # Note: In cryptography AESGCM.encrypt returns ciphertext + 16-byte tag appended at the end
        aesgcm = AESGCM(dek)
        # Associated data binds the original filename to prevent ciphertext transplantation
        associated_data = original_filename.encode('utf-8')
        encrypted_blob = aesgcm.encrypt(nonce, plaintext, associated_data)

        # Split ciphertext and authentication tag (last 16 bytes)
        tag = encrypted_blob[-16:]
        ciphertext = encrypted_blob[:-16]

        # 5. Calculate ciphertext SHA-256
        ciphertext_hash = hashlib.sha256(ciphertext).hexdigest()

        # 6. Wrap DEK using Master KEK
        wrapped_dek_b64 = self._wrap_dek(dek)

        return {
            "ciphertext": ciphertext,
            "raw_encrypted_blob": encrypted_blob,
            "tag_b64": base64.b64encode(tag).decode('utf-8'),
            "nonce_b64": base64.b64encode(nonce).decode('utf-8'),
            "wrapped_dek_b64": wrapped_dek_b64,
            "plaintext_hash_sha256": plaintext_hash,
            "ciphertext_hash_sha256": ciphertext_hash,
            "algorithm": "AES-256-GCM"
        }

    def decrypt_data(
        self,
        ciphertext: bytes,
        nonce_b64: str,
        tag_b64: str,
        wrapped_dek_b64: str,
        original_filename: str,
        expected_plaintext_hash: str = None
    ) -> bytes:
        """
        Decrypts ciphertext using envelope key recovery and AES-256-GCM authentication.
        Rejects immediately if authentication tag verification fails.
        """
        # 1. Unwrap the DEK
        dek = self._unwrap_dek(wrapped_dek_b64)

        # 2. Reconstruct nonce and authentication tag
        try:
            nonce = base64.b64decode(nonce_b64)
            tag = base64.b64decode(tag_b64)
            if len(nonce) != 12:
                raise ValueError("Invalid nonce length (must be 96 bits / 12 bytes).")
            if len(tag) != 16:
                raise ValueError("Invalid tag length (must be 128 bits / 16 bytes).")
        except Exception as e:
            raise IntegrityVerificationError(f"Malformed nonce or tag: {str(e)}")

        # 3. Recombine ciphertext + tag for cryptography library AESGCM
        full_encrypted_blob = ciphertext + tag
        associated_data = original_filename.encode('utf-8')

        # 4. Decrypt and verify tag
        try:
            aesgcm = AESGCM(dek)
            plaintext = aesgcm.decrypt(nonce, full_encrypted_blob, associated_data)
        except InvalidTag:
            raise IntegrityVerificationError(
                "AES-256-GCM authentication tag verification failed! The file has been modified or corrupted."
            )
        except Exception as e:
            raise IntegrityVerificationError(f"Decryption failed: {str(e)}")

        # 5. Optional verification of plaintext hash
        if expected_plaintext_hash:
            calculated_hash = hashlib.sha256(plaintext).hexdigest()
            if calculated_hash != expected_plaintext_hash:
                raise IntegrityVerificationError(
                    "Integrity mismatch: Recovered plaintext hash does not match recorded SHA-256."
                )

        return plaintext

# Global service instance
encryption_service = EnvelopeEncryptionService()
