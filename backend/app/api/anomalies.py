from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import NetworkEvent, AnomalyDetection, User
from app.schemas.schemas import NetworkEventResponse, AnomalyDetectionResponse
from app.security.auth import get_current_user

router = APIRouter(prefix="/anomalies", tags=["Anomaly Detection (Isolation Forest)"])

@router.get("", response_model=List[NetworkEventResponse])
def list_anomalies(
    anomalies_only: bool = True,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves network events filtered by Isolation Forest anomaly classification."""
    query = db.query(NetworkEvent).join(AnomalyDetection)
    if anomalies_only:
        query = query.filter(AnomalyDetection.is_anomaly == True)

    events = query.order_by(NetworkEvent.timestamp.desc()).offset(offset).limit(limit).all()
    return events

@router.get("/{event_id}", response_model=NetworkEventResponse)
def get_anomaly_by_id(event_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieves detailed anomaly scores and features for an event."""
    event = db.query(NetworkEvent).filter(NetworkEvent.event_id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event
