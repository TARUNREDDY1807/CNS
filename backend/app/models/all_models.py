import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, Enum, Index
)
from sqlalchemy.orm import relationship
from app.database.session import Base

class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    ANALYST = "ANALYST"
    VIEWER = "VIEWER"

class RiskCategory(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class InvestigationStatus(str, enum.Enum):
    NEW = "NEW"
    UNDER_INVESTIGATION = "UNDER INVESTIGATION"
    RESOLVED = "RESOLVED"
    FALSE_POSITIVE = "FALSE POSITIVE"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    email = Column(String(128), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    full_name = Column(String(128), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.ANALYST, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    encrypted_files = relationship("EncryptedFile", back_populates="uploader")
    assigned_investigations = relationship("Investigation", back_populates="assignee")

class NetworkEvent(Base):
    __tablename__ = "network_events"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(64), unique=True, index=True, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    source_type = Column(String(32), default="REFERENCE_DATASET", index=True, nullable=False)  # "REFERENCE_DATASET" or "LIVE_CAPTURE"
    source_ip = Column(String(45), nullable=False)
    destination_ip = Column(String(45), nullable=False)
    source_port = Column(Integer, nullable=False)
    destination_port = Column(Integer, nullable=False)
    protocol = Column(String(16), nullable=False)
    packet_length = Column(Integer, default=0, nullable=False)
    flow_duration = Column(Float, default=0.0, nullable=False)
    packet_count = Column(Integer, default=1, nullable=False)
    bytes_transferred = Column(Integer, default=0, nullable=False)
    tcp_flags = Column(String(32), default="", nullable=False)
    raw_features = Column(Text, nullable=True)  # JSON-encoded features

    # Relationships
    threat_detection = relationship("ThreatDetection", back_populates="event", uselist=False, cascade="all, delete-orphan")
    anomaly_detection = relationship("AnomalyDetection", back_populates="event", uselist=False, cascade="all, delete-orphan")
    risk_assessment = relationship("RiskAssessment", back_populates="event", uselist=False, cascade="all, delete-orphan")
    investigations = relationship("Investigation", back_populates="event", cascade="all, delete-orphan")

class CapturedPacket(Base):
    __tablename__ = "captured_packets"

    id = Column(Integer, primary_key=True, index=True)
    capture_session_id = Column(String(64), index=True, nullable=False)
    packet_index = Column(Integer, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    interface_name = Column(String(64), nullable=False)
    source_ip = Column(String(45), nullable=False)
    destination_ip = Column(String(45), nullable=False)
    source_port = Column(Integer, default=0, nullable=False)
    destination_port = Column(Integer, default=0, nullable=False)
    protocol = Column(String(16), nullable=False)
    length = Column(Integer, nullable=False)
    tcp_flags = Column(String(32), default="", nullable=False)
    info = Column(String(256), default="", nullable=False)

class ThreatDetection(Base):
    __tablename__ = "threat_detections"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(64), ForeignKey("network_events.event_id"), unique=True, index=True, nullable=False)
    model_name = Column(String(64), default="RandomForestClassifier", nullable=False)
    model_version = Column(String(32), default="v1.0", nullable=False)
    prediction = Column(String(64), nullable=False)  # e.g., "Normal", "DoS", "PortScan", etc.
    confidence = Column(Float, nullable=False)
    is_threat = Column(Boolean, default=False, nullable=False)
    feature_importance_summary = Column(Text, nullable=True)
    detected_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    event = relationship("NetworkEvent", back_populates="threat_detection")

class AnomalyDetection(Base):
    __tablename__ = "anomaly_detections"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(64), ForeignKey("network_events.event_id"), unique=True, index=True, nullable=False)
    model_name = Column(String(64), default="IsolationForest", nullable=False)
    model_version = Column(String(32), default="v1.0", nullable=False)
    is_anomaly = Column(Boolean, default=False, nullable=False)
    anomaly_score = Column(Float, nullable=False)  # Raw decision function output
    normalized_anomaly_score = Column(Float, nullable=False)  # Scaled 0.0 to 1.0
    detected_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    event = relationship("NetworkEvent", back_populates="anomaly_detection")

class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(64), ForeignKey("network_events.event_id"), unique=True, index=True, nullable=False)
    risk_score = Column(Float, nullable=False)  # 0.0 - 100.0
    risk_category = Column(Enum(RiskCategory), nullable=False)  # LOW, MODERATE, HIGH, CRITICAL
    contributing_factors = Column(Text, nullable=True)  # JSON-encoded scores
    assessed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    event = relationship("NetworkEvent", back_populates="risk_assessment")

class EncryptedFile(Base):
    __tablename__ = "encrypted_files"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(String(64), unique=True, index=True, nullable=False)
    original_filename = Column(String(256), nullable=False)
    encrypted_filename = Column(String(256), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    mime_type = Column(String(128), default="application/octet-stream", nullable=False)
    encrypted_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(32), default="ENCRYPTED", nullable=False)  # "ENCRYPTED", "DECRYPTED", "VERIFICATION_FAILED"
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    uploader = relationship("User", back_populates="encrypted_files")
    metadata_rel = relationship("EncryptionMetadata", back_populates="file_rel", uselist=False, cascade="all, delete-orphan")

class EncryptionMetadata(Base):
    __tablename__ = "encryption_metadata"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(String(64), ForeignKey("encrypted_files.file_id"), unique=True, index=True, nullable=False)
    algorithm = Column(String(32), default="AES-256-GCM", nullable=False)
    nonce_b64 = Column(String(64), nullable=False)  # Base64 96-bit (12 bytes)
    tag_b64 = Column(String(64), nullable=False)    # Base64 128-bit (16 bytes)
    wrapped_dek_b64 = Column(String(128), nullable=False)  # Base64 envelope-encrypted 256-bit DEK
    kek_identifier = Column(String(64), default="master-kek-v1", nullable=False)
    ciphertext_hash_sha256 = Column(String(64), nullable=False)
    plaintext_hash_sha256 = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    file_rel = relationship("EncryptedFile", back_populates="metadata_rel")

class Investigation(Base):
    __tablename__ = "investigations"

    id = Column(Integer, primary_key=True, index=True)
    investigation_id = Column(String(64), unique=True, index=True, nullable=False)
    event_id = Column(String(64), ForeignKey("network_events.event_id"), index=True, nullable=False)
    assigned_to_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(Enum(InvestigationStatus), default=InvestigationStatus.NEW, nullable=False)
    severity = Column(Enum(RiskCategory), default=RiskCategory.MODERATE, nullable=False)
    title = Column(String(256), nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    event = relationship("NetworkEvent", back_populates="investigations")
    assignee = relationship("User", back_populates="assigned_investigations")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(String(64), unique=True, index=True, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    user_id = Column(Integer, nullable=True)
    action = Column(String(64), index=True, nullable=False)
    event_id = Column(String(64), nullable=True)
    details = Column(Text, nullable=False)
    ip_address = Column(String(45), nullable=True)
    prev_hash = Column(String(64), nullable=False)
    current_hash = Column(String(64), nullable=False)

class SecurityPolicy(Base):
    __tablename__ = "security_policies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(64), unique=True, nullable=False)
    risk_category = Column(Enum(RiskCategory), unique=True, nullable=False)
    require_admin_approval = Column(Boolean, default=False, nullable=False)
    restrict_file_access = Column(Boolean, default=False, nullable=False)
    block_operations = Column(Boolean, default=False, nullable=False)
    generate_critical_alert = Column(Boolean, default=False, nullable=False)
    description = Column(Text, default="", nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    model_type = Column(String(32), nullable=False)  # "RANDOM_FOREST" or "ISOLATION_FOREST"
    version = Column(String(32), nullable=False)
    file_path = Column(String(256), nullable=False)
    accuracy = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)
    f1_score = Column(Float, nullable=True)
    parameters = Column(Text, nullable=True)  # JSON
    metrics = Column(Text, nullable=True)     # JSON detailed metrics / confusion matrix
    is_active = Column(Boolean, default=True, nullable=False)
    trained_at = Column(DateTime, default=datetime.utcnow, nullable=False)
