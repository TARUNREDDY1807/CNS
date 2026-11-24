from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import AuditLog, User
from app.schemas.schemas import AuditLogResponse, AuditVerificationResponse
from app.audit.audit_service import audit_service
from app.security.auth import get_current_user

router = APIRouter(prefix="/audit", tags=["Security Audit Logging"])

@router.get("/logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    action: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves immutable hash-chained audit log records in reverse chronological order."""
    query = db.query(AuditLog)
    if action:
        query = query.filter(AuditLog.action == action)
    logs = query.order_by(AuditLog.id.desc()).offset(offset).limit(limit).all()
    return logs

@router.get("/verify", response_model=AuditVerificationResponse)
def verify_audit_integrity(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Cryptographically verifies the SHA-256 hash chain across all audit log records.
    Detects any database tampering, out-of-order records, or modified fields.
    """
    res = audit_service.verify_integrity(db)
    return res
