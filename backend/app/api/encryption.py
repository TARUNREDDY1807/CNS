import os
import uuid
import base64
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Response
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session
import io

from app.core.config import settings
from app.database.session import get_db
from app.models.all_models import (
    EncryptedFile, EncryptionMetadata, User, UserRole, RiskAssessment, RiskCategory
)
from app.schemas.schemas import EncryptedFileResponse
from app.encryption.aes_gcm import encryption_service, IntegrityVerificationError, KeyManagementError
from app.security.policy_engine import policy_engine, PolicyViolationError
from app.security.auth import get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/encryption", tags=["AES-256-GCM Envelope Encryption"])

@router.get("/files", response_model=List[EncryptedFileResponse])
def list_encrypted_files(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lists files protected with AES-256-GCM envelope encryption."""
    files = db.query(EncryptedFile).order_by(EncryptedFile.created_at.desc()).all()
    res = []
    for f in files:
        meta = f.metadata_rel
        res.append({
            "id": f.id,
            "file_id": f.file_id,
            "original_filename": f.original_filename,
            "encrypted_filename": f.encrypted_filename,
            "file_size_bytes": f.file_size_bytes,
            "mime_type": f.mime_type,
            "status": f.status,
            "created_at": f.created_at,
            "algorithm": meta.algorithm if meta else "AES-256-GCM",
            "ciphertext_hash_sha256": meta.ciphertext_hash_sha256 if meta else None
        })
    return res

@router.post("/encrypt", response_model=EncryptedFileResponse)
async def encrypt_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Encrypts an uploaded sensitive file using AES-256-GCM and Envelope Encryption:
    1. Generates 256-bit DEK and unique 96-bit nonce.
    2. Encrypts payload with AES-GCM (producing 128-bit authentication tag).
    3. Wraps DEK with Master KEK.
    4. Evaluates risk-based adaptive security policy before storage.
    """
    # Read plaintext payload
    content = await file.read()
    file_size = len(content)

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds maximum upload size of {settings.MAX_UPLOAD_SIZE_MB}MB.")

    # Determine current system risk posture for adaptive policy check
    latest_high_risk = db.query(RiskAssessment).filter(RiskAssessment.risk_category.in_([RiskCategory.HIGH, RiskCategory.CRITICAL])).first()
    current_posture = RiskCategory.HIGH if latest_high_risk else RiskCategory.LOW

    try:
        policy_engine.evaluate_operation(
            db=db,
            user=current_user,
            operation="FILE_ENCRYPT",
            current_risk_category=current_posture
        )
    except PolicyViolationError as pve:
        audit_service.log_event(
            db=db,
            action="POLICY_BLOCKED_OPERATION",
            user_id=current_user.id,
            details=str(pve)
        )
        raise HTTPException(status_code=403, detail=str(pve))

    file_id = f"FILE-{uuid.uuid4().hex[:10].upper()}"
    enc_filename = f"{file_id}.enc"
    enc_path = os.path.join(settings.ENCRYPTED_FILES_PATH, enc_filename)

    # Execute AES-256-GCM authenticated envelope encryption
    enc_result = encryption_service.encrypt_data(
        plaintext=content,
        original_filename=file.filename
    )

    # Save raw ciphertext on disk
    with open(enc_path, "wb") as f_out:
        f_out.write(enc_result["ciphertext"])

    # Save DB records
    enc_file = EncryptedFile(
        file_id=file_id,
        original_filename=file.filename,
        encrypted_filename=enc_filename,
        file_size_bytes=file_size,
        mime_type=file.content_type or "application/octet-stream",
        encrypted_by_user_id=current_user.id,
        status="ENCRYPTED"
    )
    db.add(enc_file)

    enc_meta = EncryptionMetadata(
        file_id=file_id,
        algorithm="AES-256-GCM",
        nonce_b64=enc_result["nonce_b64"],
        tag_b64=enc_result["tag_b64"],
        wrapped_dek_b64=enc_result["wrapped_dek_b64"],
        kek_identifier="master-kek-v1",
        ciphertext_hash_sha256=enc_result["ciphertext_hash_sha256"],
        plaintext_hash_sha256=enc_result["plaintext_hash_sha256"]
    )
    db.add(enc_meta)
    db.commit()

    audit_service.log_event(
        db=db,
        action="FILE_ENCRYPTED",
        user_id=current_user.id,
        details=f"Encrypted {file.filename} (Size: {file_size} bytes, Algorithm: AES-256-GCM) with File ID {file_id}"
    )

    return {
        "id": enc_file.id,
        "file_id": file_id,
        "original_filename": file.filename,
        "encrypted_filename": enc_filename,
        "file_size_bytes": file_size,
        "mime_type": enc_file.mime_type,
        "status": "ENCRYPTED",
        "created_at": enc_file.created_at,
        "algorithm": "AES-256-GCM",
        "ciphertext_hash_sha256": enc_result["ciphertext_hash_sha256"]
    }

@router.post("/decrypt/{file_id}")
def decrypt_file(file_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Decrypts an encrypted file after verifying AES-256-GCM authentication tag:
    1. Unwraps DEK via Master KEK.
    2. Validates 128-bit authentication tag.
    3. Rejects modified ciphertext immediately with integrity failure.
    4. Evaluates risk policy constraints.
    """
    enc_file = db.query(EncryptedFile).filter(EncryptedFile.file_id == file_id).first()
    if not enc_file:
        raise HTTPException(status_code=404, detail="Encrypted file not found")

    meta = enc_file.metadata_rel
    if not meta:
        raise HTTPException(status_code=500, detail="Encryption metadata missing")

    # Adaptive Policy evaluation
    latest_high_risk = db.query(RiskAssessment).filter(RiskAssessment.risk_category.in_([RiskCategory.HIGH, RiskCategory.CRITICAL])).first()
    current_posture = RiskCategory.HIGH if latest_high_risk else RiskCategory.LOW

    try:
        policy_engine.evaluate_operation(
            db=db,
            user=current_user,
            operation="FILE_DECRYPT",
            current_risk_category=current_posture
        )
    except PolicyViolationError as pve:
        audit_service.log_event(
            db=db,
            action="POLICY_BLOCKED_DECRYPT",
            user_id=current_user.id,
            details=str(pve)
        )
        raise HTTPException(status_code=403, detail=str(pve))

    enc_path = os.path.join(settings.ENCRYPTED_FILES_PATH, enc_file.encrypted_filename)
    if not os.path.exists(enc_path):
        raise HTTPException(status_code=404, detail="Ciphertext payload missing on server disk")

    with open(enc_path, "rb") as f_in:
        ciphertext = f_in.read()

    try:
        recovered_plaintext = encryption_service.decrypt_data(
            ciphertext=ciphertext,
            nonce_b64=meta.nonce_b64,
            tag_b64=meta.tag_b64,
            wrapped_dek_b64=meta.wrapped_dek_b64,
            original_filename=enc_file.original_filename,
            expected_plaintext_hash=meta.plaintext_hash_sha256
        )
    except IntegrityVerificationError as ive:
        enc_file.status = "VERIFICATION_FAILED"
        db.commit()
        audit_service.log_event(
            db=db,
            action="INTEGRITY_VERIFICATION_FAILED",
            user_id=current_user.id,
            details=f"Decryption integrity check FAILED for {file_id}: {str(ive)}"
        )
        raise HTTPException(status_code=400, detail=str(ive))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decryption error: {str(e)}")

    enc_file.status = "DECRYPTED"
    db.commit()

    audit_service.log_event(
        db=db,
        action="FILE_DECRYPTED",
        user_id=current_user.id,
        details=f"Successfully authenticated and decrypted file {enc_file.original_filename} ({file_id})"
    )

    # Return as downloadable binary stream
    return StreamingResponse(
        io.BytesIO(recovered_plaintext),
        media_type=enc_file.mime_type,
        headers={"Content-Disposition": f"attachment; filename={enc_file.original_filename}"}
    )

@router.get("/files/{file_id}")
def get_file_metadata(file_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieves full encryption metadata and integrity status for an encrypted file."""
    enc_file = db.query(EncryptedFile).filter(EncryptedFile.file_id == file_id).first()
    if not enc_file:
        raise HTTPException(status_code=404, detail="File not found")

    meta = enc_file.metadata_rel
    return {
        "file_id": enc_file.file_id,
        "original_filename": enc_file.original_filename,
        "encrypted_filename": enc_file.encrypted_filename,
        "file_size_bytes": enc_file.file_size_bytes,
        "mime_type": enc_file.mime_type,
        "status": enc_file.status,
        "created_at": enc_file.created_at,
        "metadata": {
            "algorithm": meta.algorithm if meta else None,
            "nonce_b64": meta.nonce_b64 if meta else None,
            "tag_b64": meta.tag_b64 if meta else None,
            "kek_identifier": meta.kek_identifier if meta else None,
            "ciphertext_hash_sha256": meta.ciphertext_hash_sha256 if meta else None,
            "plaintext_hash_sha256": meta.plaintext_hash_sha256 if meta else None,
        }
    }
