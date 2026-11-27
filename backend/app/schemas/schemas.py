from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict
from app.models.all_models import UserRole, RiskCategory, InvestigationStatus

# Authentication Schemas
class UserLogin(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: str
    role: UserRole = UserRole.ANALYST

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    exp: Optional[int] = None

# Network Event Schemas
class NetworkEventCreate(BaseModel):
    source_type: str = "REFERENCE_DATASET"
    source_ip: str
    destination_ip: str
    source_port: int
    destination_port: int
    protocol: str
    packet_length: int = 0
    flow_duration: float = 0.0
    packet_count: int = 1
    bytes_transferred: int = 0
    tcp_flags: str = ""
    raw_features: Optional[str] = None

class ThreatDetectionResponse(BaseModel):
    id: int
    event_id: str
    model_name: str
    model_version: str
    prediction: str
    confidence: float
    is_threat: bool
    detected_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AnomalyDetectionResponse(BaseModel):
    id: int
    event_id: str
    model_name: str
    model_version: str
    is_anomaly: bool
    anomaly_score: float
    normalized_anomaly_score: float
    detected_at: datetime

    model_config = ConfigDict(from_attributes=True)

class RiskAssessmentResponse(BaseModel):
    id: int
    event_id: str
    risk_score: float
    risk_category: RiskCategory
    contributing_factors: Optional[str] = None
    assessed_at: datetime

    model_config = ConfigDict(from_attributes=True)

class NetworkEventResponse(BaseModel):
    id: int
    event_id: str
    timestamp: datetime
    source_type: str
    source_ip: str
    destination_ip: str
    source_port: int
    destination_port: int
    protocol: str
    packet_length: int
    flow_duration: float
    packet_count: int
    bytes_transferred: int
    tcp_flags: str
    threat_detection: Optional[ThreatDetectionResponse] = None
    anomaly_detection: Optional[AnomalyDetectionResponse] = None
    risk_assessment: Optional[RiskAssessmentResponse] = None

    model_config = ConfigDict(from_attributes=True)

# Live Capture Schemas
class CaptureStartRequest(BaseModel):
    interface_name: Optional[str] = None
    max_packets: int = 100
    timeout_seconds: int = 30

class CaptureStatusResponse(BaseModel):
    is_capturing: bool
    interface_name: Optional[str] = None
    packets_captured: int
    start_time: Optional[datetime] = None
    elapsed_seconds: float = 0.0

class CapturedPacketResponse(BaseModel):
    id: int
    capture_session_id: str
    packet_index: int
    timestamp: datetime
    interface_name: str
    source_ip: str
    destination_ip: str
    source_port: int
    destination_port: int
    protocol: str
    length: int
    tcp_flags: str
    info: str

    model_config = ConfigDict(from_attributes=True)

# Encryption Schemas
class EncryptedFileResponse(BaseModel):
    id: int
    file_id: str
    original_filename: str
    encrypted_filename: str
    file_size_bytes: int
    mime_type: str
    status: str
    created_at: datetime
    algorithm: Optional[str] = "AES-256-GCM"
    ciphertext_hash_sha256: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class DecryptRequest(BaseModel):
    file_id: str

# Investigation Schemas
class InvestigationCreate(BaseModel):
    event_id: str
    title: str
    notes: Optional[str] = ""
    severity: RiskCategory = RiskCategory.MODERATE

class InvestigationUpdate(BaseModel):
    status: Optional[InvestigationStatus] = None
    severity: Optional[RiskCategory] = None
    notes: Optional[str] = None
    assigned_to_user_id: Optional[int] = None

class InvestigationResponse(BaseModel):
    id: int
    investigation_id: str
    event_id: str
    assigned_to_user_id: Optional[int] = None
    status: InvestigationStatus
    severity: RiskCategory
    title: str
    notes: str
    created_at: datetime
    updated_at: datetime
    event: Optional[NetworkEventResponse] = None

    model_config = ConfigDict(from_attributes=True)

# Audit Schemas
class AuditLogResponse(BaseModel):
    id: int
    audit_id: str
    timestamp: datetime
    user_id: Optional[int] = None
    action: str
    event_id: Optional[str] = None
    details: str
    ip_address: Optional[str] = None
    prev_hash: str
    current_hash: str

    model_config = ConfigDict(from_attributes=True)

class AuditVerificationResponse(BaseModel):
    is_valid: bool
    total_records: int
    tampered_records: List[str] = []
    message: str

# Security Policy Schemas
class SecurityPolicyResponse(BaseModel):
    id: int
    name: str
    risk_category: RiskCategory
    require_admin_approval: bool
    restrict_file_access: bool
    block_operations: bool
    generate_critical_alert: bool
    description: str

    model_config = ConfigDict(from_attributes=True)

class SecurityPolicyUpdate(BaseModel):
    require_admin_approval: Optional[bool] = None
    restrict_file_access: Optional[bool] = None
    block_operations: Optional[bool] = None
    generate_critical_alert: Optional[bool] = None
    description: Optional[str] = None

# ML & Performance Schemas
class ModelStatusResponse(BaseModel):
    random_forest_ready: bool
    isolation_forest_ready: bool
    rf_version: Optional[str] = None
    if_version: Optional[str] = None
    trained_at: Optional[datetime] = None
    classes: List[str] = []

class ModelMetricsResponse(BaseModel):
    model_name: str
    model_type: str
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1_score: Optional[float] = None
    confusion_matrix: Optional[List[List[int]]] = None
    class_report: Optional[Dict[str, Any]] = None
    train_size: Optional[int] = None
    test_size: Optional[int] = None
    anomaly_percentage: Optional[float] = None
    contamination: Optional[float] = None

# Dashboard Overview
class DashboardOverviewResponse(BaseModel):
    security_status: str
    total_events: int
    live_packets: int
    detected_threats: int
    detected_anomalies: int
    critical_alerts: int
    high_risk_events: int
    encrypted_files: int
    threat_breakdown: Dict[str, int]
    risk_distribution: Dict[str, int]
    recent_activity: List[Dict[str, Any]]
