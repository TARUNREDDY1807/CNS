import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import Investigation, InvestigationStatus, NetworkEvent, User, RiskCategory
from app.schemas.schemas import InvestigationCreate, InvestigationUpdate, InvestigationResponse
from app.security.auth import get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/investigations", tags=["Threat Investigation Center"])

@router.get("", response_model=List[InvestigationResponse])
def list_investigations(
    status: Optional[InvestigationStatus] = None,
    severity: Optional[RiskCategory] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Lists threat investigations with optional status and severity filtering."""
    query = db.query(Investigation)
    if status:
        query = query.filter(Investigation.status == status)
    if severity:
        query = query.filter(Investigation.severity == severity)

    investigations = query.order_by(Investigation.updated_at.desc()).offset(offset).limit(limit).all()
    return investigations

@router.post("", response_model=InvestigationResponse)
def create_investigation(
    data: InvestigationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Opens a new formal security investigation for an anomalous or threatening network event."""
    event = db.query(NetworkEvent).filter(NetworkEvent.event_id == data.event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Network event not found")

    inv_id = f"INV-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    inv = Investigation(
        investigation_id=inv_id,
        event_id=data.event_id,
        assigned_to_user_id=current_user.id,
        status=InvestigationStatus.NEW,
        severity=data.severity,
        title=data.title,
        notes=data.notes or f"Investigation initiated by {current_user.username}"
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    audit_service.log_event(
        db=db,
        action="INVESTIGATION_OPENED",
        user_id=current_user.id,
        event_id=data.event_id,
        details=f"Opened investigation {inv_id} for event {data.event_id}: {data.title}"
    )

    return inv

@router.patch("/{investigation_id}", response_model=InvestigationResponse)
def update_investigation(
    investigation_id: str,
    data: InvestigationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Updates investigation status (NEW, UNDER INVESTIGATION, RESOLVED, FALSE POSITIVE) and appends notes."""
    inv = db.query(Investigation).filter(Investigation.investigation_id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation record not found")

    old_status = inv.status.value
    if data.status:
        inv.status = data.status
    if data.severity:
        inv.severity = data.severity
    if data.assigned_to_user_id is not None:
        inv.assigned_to_user_id = data.assigned_to_user_id
    if data.notes:
        timestamp_prefix = f"\n[{datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} - {current_user.username}]: "
        inv.notes = (inv.notes or "") + timestamp_prefix + data.notes

    inv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(inv)

    audit_service.log_event(
        db=db,
        action="INVESTIGATION_UPDATED",
        user_id=current_user.id,
        event_id=inv.event_id,
        details=f"Investigation {investigation_id} updated from '{old_status}' to '{inv.status.value}'"
    )

    return inv
