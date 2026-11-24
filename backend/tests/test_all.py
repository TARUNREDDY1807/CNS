import pytest
import os
import base64
from fastapi.testclient import TestClient
from app.main import app
from app.encryption.aes_gcm import encryption_service, IntegrityVerificationError
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector
from app.services.risk_engine import risk_engine
from app.database.session import SessionLocal
from app.audit.audit_service import audit_service
from app.models.all_models import UserRole, RiskCategory

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_aes_gcm_envelope_encryption_and_decryption():
    """Verifies that plaintext is encrypted with AES-256-GCM and correctly decrypted."""
    plaintext = b"CONFIDENTIAL_MILITARY_CYBER_DEFENSE_SPECIFICATION_2026"
    filename = "defense_spec.pdf"

    # Encrypt
    enc_result = encryption_service.encrypt_data(plaintext, filename)
    assert "ciphertext" in enc_result
    assert "tag_b64" in enc_result
    assert "nonce_b64" in enc_result
    assert "wrapped_dek_b64" in enc_result
    assert len(base64.b64decode(enc_result["nonce_b64"])) == 12  # 96-bit nonce
    assert len(base64.b64decode(enc_result["tag_b64"])) == 16    # 128-bit tag

    # Decrypt
    decrypted = encryption_service.decrypt_data(
        ciphertext=enc_result["ciphertext"],
        nonce_b64=enc_result["nonce_b64"],
        tag_b64=enc_result["tag_b64"],
        wrapped_dek_b64=enc_result["wrapped_dek_b64"],
        original_filename=filename,
        expected_plaintext_hash=enc_result["plaintext_hash_sha256"]
    )
    assert decrypted == plaintext

def test_aes_gcm_tampered_ciphertext_rejection():
    """Verifies that any modification to ciphertext or authentication tag causes immediate failure."""
    plaintext = b"TOP_SECRET_INTELLIGENCE_PAYLOAD"
    filename = "intel.dat"

    enc_result = encryption_service.encrypt_data(plaintext, filename)
    tampered_ciphertext = bytearray(enc_result["ciphertext"])
    tampered_ciphertext[0] ^= 0xFF  # Flip bits in ciphertext

    with pytest.raises(IntegrityVerificationError):
        encryption_service.decrypt_data(
            ciphertext=bytes(tampered_ciphertext),
            nonce_b64=enc_result["nonce_b64"],
            tag_b64=enc_result["tag_b64"],
            wrapped_dek_b64=enc_result["wrapped_dek_b64"],
            original_filename=filename
        )

def test_random_forest_prediction():
    """Tests supervised Random Forest classifier on known traffic patterns."""
    sample_dos_traffic = {
        "source_port": 54321,
        "destination_port": 80,
        "flow_duration": 0.5,
        "packet_count": 2500,
        "bytes_transferred": 125000,
        "packet_length_mean": 50.0,
        "protocol": "TCP",
        "tcp_flags": "SYN"
    }
    result = rf_classifier.predict_record(sample_dos_traffic)
    assert "prediction" in result
    assert "confidence" in result
    assert result["is_threat"] == True

def test_isolation_forest_anomaly_detection():
    """Tests unsupervised Isolation Forest on anomalous zero-day flow."""
    sample_anomaly = {
        "source_port": 61234,
        "destination_port": 31337,
        "flow_duration": 4500.0,
        "packet_count": 80,
        "bytes_transferred": 96000,
        "packet_length_mean": 1200.0,
        "protocol": "TCP",
        "tcp_flags": "ACK,PSH"
    }
    result = if_detector.detect_record(sample_anomaly)
    assert "anomaly_score" in result
    assert "normalized_anomaly_score" in result
    assert 0.0 <= result["normalized_anomaly_score"] <= 1.0

def test_risk_scoring_engine():
    """Tests composite risk scoring across threat and anomaly indicators."""
    rf_res = {"prediction": "DoS", "confidence": 0.95}
    if_res = {"is_anomaly": True, "normalized_anomaly_score": 0.85}
    traffic = {
        "destination_port": 80,
        "packet_count": 3000,
        "bytes_transferred": 150000,
        "tcp_flags": "SYN"
    }
    risk_score, risk_cat, factors = risk_engine.calculate_risk(rf_res, if_res, traffic)
    assert 0.0 <= risk_score <= 100.0
    assert risk_cat in [RiskCategory.HIGH, RiskCategory.CRITICAL]

def test_hash_chained_audit_verification():
    """Verifies that audit logging maintains a cryptographically verifiable hash chain."""
    db = SessionLocal()
    # Log test event
    audit_service.log_event(
        db=db,
        action="TEST_ACTION",
        details="Unit test verification entry"
    )
    res = audit_service.verify_integrity(db)
    db.close()
    assert res["is_valid"] == True
    assert len(res["tampered_records"]) == 0

def test_auth_login_api():
    """Verifies login endpoint with seeded admin credentials."""
    response = client.post(
        "/api/auth/login",
        data={"username": "admin", "password": "Admin@12345"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["username"] == "admin"
    assert data["user"]["role"] == "ADMIN"
