import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import NetworkEvent, ThreatDetection, AnomalyDetection, RiskAssessment, User
from app.schemas.schemas import NetworkEventCreate, NetworkEventResponse, ThreatDetectionResponse
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector
from app.services.risk_engine import risk_engine
from app.security.auth import get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/threats", tags=["Threat Detection (Random Forest)"])

@router.post("/predict", response_model=NetworkEventResponse)
def predict_threat(
    event_data: NetworkEventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Submits a network traffic record to the supervised Random Forest classifier,
    evaluates anomaly score with Isolation Forest, and calculates threat risk score.
    """
    event_id = f"EVT-ML-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"

    net_event = NetworkEvent(
        event_id=event_id,
        timestamp=datetime.utcnow(),
        source_type=event_data.source_type,
        source_ip=event_data.source_ip,
        destination_ip=event_data.destination_ip,
        source_port=event_data.source_port,
        destination_port=event_data.destination_port,
        protocol=event_data.protocol,
        packet_length=event_data.packet_length,
        flow_duration=event_data.flow_duration,
        packet_count=event_data.packet_count,
        bytes_transferred=event_data.bytes_transferred,
        tcp_flags=event_data.tcp_flags,
        raw_features=event_data.raw_features
    )
    db.add(net_event)

    # 1. Random Forest Threat Classification
    rf_res = rf_classifier.predict_record(event_data.dict())
    td = ThreatDetection(
        event_id=event_id,
        model_name="RandomForestClassifier",
        model_version=rf_res["model_version"],
        prediction=rf_res["prediction"],
        confidence=rf_res["confidence"],
        is_threat=rf_res["is_threat"]
    )
    db.add(td)

    # 2. Isolation Forest Anomaly Detection
    if_res = if_detector.detect_record(event_data.dict())
    ad = AnomalyDetection(
        event_id=event_id,
        model_name="IsolationForest",
        model_version=if_res["model_version"],
        is_anomaly=if_res["is_anomaly"],
        anomaly_score=if_res["anomaly_score"],
        normalized_anomaly_score=if_res["normalized_anomaly_score"]
    )
    db.add(ad)

    # 3. Composite Threat Risk Assessment
    risk_score, risk_cat, factors = risk_engine.calculate_risk(rf_res, if_res, event_data.dict())
    ra = RiskAssessment(
        event_id=event_id,
        risk_score=risk_score,
        risk_category=risk_cat,
        contributing_factors=str(factors)
    )
    db.add(ra)

    db.commit()
    db.refresh(net_event)

    # Audit logging for suspicious traffic
    if rf_res["is_threat"] or risk_score >= 50.0:
        audit_service.log_event(
            db=db,
            action="THREAT_DETECTED",
            user_id=current_user.id,
            event_id=event_id,
            details=f"Detected threat {rf_res['prediction']} (Confidence: {rf_res['confidence']:.2f}, Risk: {risk_score} [{risk_cat.value}]) from {event_data.source_ip}"
        )

    return net_event

@router.get("", response_model=List[NetworkEventResponse])
def get_threats(
    is_threat_only: bool = False,
    source_type: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves network events with ML threat detection metadata."""
    query = db.query(NetworkEvent)
    if source_type:
        query = query.filter(NetworkEvent.source_type == source_type)
    if is_threat_only:
        query = query.join(ThreatDetection).filter(ThreatDetection.is_threat == True)

    events = query.order_by(NetworkEvent.timestamp.desc()).offset(offset).limit(limit).all()
    return events

@router.get("/{event_id}", response_model=NetworkEventResponse)
def get_threat_by_id(event_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieves full detection details for a specific event."""
    event = db.query(NetworkEvent).filter(NetworkEvent.event_id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Network event not found")
    return event
