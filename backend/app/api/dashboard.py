from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.all_models import (
    NetworkEvent, ThreatDetection, AnomalyDetection, RiskAssessment,
    EncryptedFile, RiskCategory, User
)
from app.schemas.schemas import DashboardOverviewResponse
from app.security.auth import get_current_user
from app.network.packet_collector import packet_collector

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Returns comprehensive SOC dashboard statistics aggregated from real database records."""
    total_events = db.query(NetworkEvent).count()
    detected_threats = db.query(ThreatDetection).filter(ThreatDetection.is_threat == True).count()
    detected_anomalies = db.query(AnomalyDetection).filter(AnomalyDetection.is_anomaly == True).count()
    critical_alerts = db.query(RiskAssessment).filter(RiskAssessment.risk_category == RiskCategory.CRITICAL).count()
    high_risk_events = db.query(RiskAssessment).filter(RiskAssessment.risk_category == RiskCategory.HIGH).count()
    encrypted_files_count = db.query(EncryptedFile).count()

    # Threat prediction breakdown
    threat_query = db.query(ThreatDetection.prediction, func.count(ThreatDetection.id)).group_by(ThreatDetection.prediction).all()
    threat_breakdown = {row[0]: row[1] for row in threat_query}
    if not threat_breakdown:
        threat_breakdown = {"Normal": 0, "DoS": 0, "PortScan": 0, "BruteForce": 0, "Infiltration": 0}

    # Risk distribution
    risk_query = db.query(RiskAssessment.risk_category, func.count(RiskAssessment.id)).group_by(RiskAssessment.risk_category).all()
    risk_distribution = {cat.value: 0 for cat in RiskCategory}
    for row in risk_query:
        if row[0]:
            risk_distribution[row[0].value] = row[1]

    # Overall system security status
    if critical_alerts > 0:
        sec_status = "CRITICAL THREAT"
    elif high_risk_events > 0:
        sec_status = "ELEVATED RISK"
    elif detected_threats > 0:
        sec_status = "MONITORED"
    else:
        sec_status = "SECURE / NORMAL"

    # Recent activity
    recent_events = (
        db.query(NetworkEvent)
        .order_by(NetworkEvent.timestamp.desc())
        .limit(10)
        .all()
    )
    recent_activity = []
    for evt in recent_events:
        recent_activity.append({
            "event_id": evt.event_id,
            "timestamp": evt.timestamp.isoformat(),
            "source_ip": evt.source_ip,
            "destination_ip": evt.destination_ip,
            "protocol": evt.protocol,
            "threat": evt.threat_detection.prediction if evt.threat_detection else "Unclassified",
            "is_anomaly": evt.anomaly_detection.is_anomaly if evt.anomaly_detection else False,
            "risk_score": evt.risk_assessment.risk_score if evt.risk_assessment else 0.0,
            "risk_category": evt.risk_assessment.risk_category.value if evt.risk_assessment else "LOW"
        })

    return {
        "security_status": sec_status,
        "total_events": total_events,
        "live_packets": len(packet_collector.captured_packets),
        "detected_threats": detected_threats,
        "detected_anomalies": detected_anomalies,
        "critical_alerts": critical_alerts,
        "high_risk_events": high_risk_events,
        "encrypted_files": encrypted_files_count,
        "threat_breakdown": threat_breakdown,
        "risk_distribution": risk_distribution,
        "recent_activity": recent_activity
    }

@router.get("/traffic")
def get_traffic_telemetry(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Returns time-series telemetry for network traffic charts."""
    events = (
        db.query(NetworkEvent)
        .order_by(NetworkEvent.timestamp.desc())
        .limit(100)
        .all()
    )
    telemetry = []
    for evt in reversed(events):
        telemetry.append({
            "time": evt.timestamp.strftime("%H:%M:%S"),
            "packets": evt.packet_count,
            "bytes": evt.bytes_transferred,
            "protocol": evt.protocol,
            "source_type": evt.source_type,
            "is_threat": evt.threat_detection.is_threat if evt.threat_detection else False,
            "is_anomaly": evt.anomaly_detection.is_anomaly if evt.anomaly_detection else False,
            "risk_score": evt.risk_assessment.risk_score if evt.risk_assessment else 0.0
        })
    return telemetry
