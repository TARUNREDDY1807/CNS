import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import NetworkEvent, CapturedPacket, ThreatDetection, AnomalyDetection, RiskAssessment, User
from app.schemas.schemas import CaptureStartRequest, CaptureStatusResponse, CapturedPacketResponse
from app.network.packet_collector import packet_collector
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector
from app.services.risk_engine import risk_engine
from app.security.auth import get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/network", tags=["Live Network Capture"])

@router.get("/interfaces")
def get_interfaces(current_user: User = Depends(get_current_user)):
    """Discovers host network interfaces available for packet capture."""
    return packet_collector.get_available_interfaces()

@router.post("/capture/start")
def start_capture(
    request: CaptureStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Starts a controlled Scapy live packet capture session."""
    res = packet_collector.start_capture(
        interface=request.interface_name,
        max_packets=request.max_packets,
        timeout_sec=request.timeout_seconds
    )
    if res.get("status") == "error":
        raise HTTPException(status_code=400, detail=res.get("message"))

    audit_service.log_event(
        db=db,
        action="PACKET_CAPTURE_START",
        user_id=current_user.id,
        details=f"Live capture started on interface {request.interface_name or 'Default'}"
    )
    return res

@router.post("/capture/stop")
def stop_capture(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Stops the active Scapy packet capture, aggregates flows, and applies ML threat assessment."""
    res = packet_collector.stop_capture()
    if res.get("status") == "idle":
        return res

    session_id = res["session_id"]

    # 1. Store raw captured packets in DB
    for pkt in packet_collector.captured_packets:
        db_pkt = CapturedPacket(
            capture_session_id=session_id,
            packet_index=pkt["packet_index"],
            timestamp=pkt["timestamp"],
            interface_name=pkt["interface_name"],
            source_ip=pkt["source_ip"],
            destination_ip=pkt["destination_ip"],
            source_port=pkt["source_port"],
            destination_port=pkt["destination_port"],
            protocol=pkt["protocol"],
            length=pkt["length"],
            tcp_flags=pkt["tcp_flags"],
            info=pkt["info"]
        )
        db.add(db_pkt)

    # 2. Aggregate into flows and run ML models
    flows = packet_collector.aggregate_flows()
    for flow in flows:
        event_id = f"EVT-LIVE-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"
        net_event = NetworkEvent(
            event_id=event_id,
            timestamp=datetime.utcnow(),
            source_type="LIVE_CAPTURE",
            source_ip=flow["source_ip"],
            destination_ip=flow["destination_ip"],
            source_port=flow["source_port"],
            destination_port=flow["destination_port"],
            protocol=flow["protocol"],
            packet_length=int(flow["packet_length_mean"]),
            flow_duration=flow["flow_duration"],
            packet_count=flow["packet_count"],
            bytes_transferred=flow["bytes_transferred"],
            tcp_flags=flow["tcp_flags"]
        )
        db.add(net_event)

        # ML Threat Classification
        rf_res = rf_classifier.predict_record(flow)
        td = ThreatDetection(
            event_id=event_id,
            model_name="RandomForestClassifier",
            model_version=rf_res["model_version"],
            prediction=rf_res["prediction"],
            confidence=rf_res["confidence"],
            is_threat=rf_res["is_threat"]
        )
        db.add(td)

        # ML Anomaly Detection
        if_res = if_detector.detect_record(flow)
        ad = AnomalyDetection(
            event_id=event_id,
            model_name="IsolationForest",
            model_version=if_res["model_version"],
            is_anomaly=if_res["is_anomaly"],
            anomaly_score=if_res["anomaly_score"],
            normalized_anomaly_score=if_res["normalized_anomaly_score"]
        )
        db.add(ad)

        # Threat Risk Scoring
        risk_score, risk_cat, factors = risk_engine.calculate_risk(rf_res, if_res, flow)
        ra = RiskAssessment(
            event_id=event_id,
            risk_score=risk_score,
            risk_category=risk_cat,
            contributing_factors=str(factors)
        )
        db.add(ra)

    db.commit()

    audit_service.log_event(
        db=db,
        action="PACKET_CAPTURE_STOP",
        user_id=current_user.id,
        details=f"Live capture session {session_id} concluded with {len(packet_collector.captured_packets)} packets and {len(flows)} aggregated flows."
    )

    res["flows_analyzed"] = len(flows)
    return res

@router.get("/capture/status", response_model=CaptureStatusResponse)
def get_capture_status(current_user: User = Depends(get_current_user)):
    """Returns the live capture status, current interface, and running packet count."""
    return packet_collector.get_status()

@router.get("/captured-events")
def get_captured_events(
    session_id: str = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves live captured packet records from the database."""
    query = db.query(CapturedPacket)
    if session_id:
        query = query.filter(CapturedPacket.capture_session_id == session_id)
    records = query.order_by(CapturedPacket.packet_index.asc()).limit(limit).all()
    return records
