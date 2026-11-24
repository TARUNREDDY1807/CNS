import io
import csv
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import NetworkEvent, ThreatDetection, AnomalyDetection, RiskAssessment, EncryptedFile, AuditLog, User
from app.security.auth import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])

@router.get("/summary")
def get_report_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Generates an executive cybersecurity summary report dataset."""
    total_events = db.query(NetworkEvent).count()
    threats = db.query(ThreatDetection).filter(ThreatDetection.is_threat == True).count()
    anomalies = db.query(AnomalyDetection).filter(AnomalyDetection.is_anomaly == True).count()
    files = db.query(EncryptedFile).count()
    audits = db.query(AuditLog).count()

    return {
        "report_generated_at": datetime.utcnow().isoformat(),
        "generated_by": current_user.username,
        "metrics": {
            "total_network_flows_analysed": total_events,
            "confirmed_threats": threats,
            "detected_anomalies": anomalies,
            "files_encrypted_aes_gcm": files,
            "security_audit_records": audits
        }
    }

@router.get("/export")
def export_report_csv(
    data_type: str = Query("threats", pattern="^(threats|anomalies|audit|encryption)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Exports actual database security records to CSV for SOC compliance."""
    output = io.StringIO()
    writer = csv.writer(output)

    if data_type == "threats":
        writer.writerow(["Event ID", "Timestamp", "Source IP", "Destination IP", "Protocol", "Prediction", "Confidence", "Is Threat", "Risk Score"])
        events = db.query(NetworkEvent).limit(500).all()
        for e in events:
            td = e.threat_detection
            ra = e.risk_assessment
            writer.writerow([
                e.event_id, e.timestamp.isoformat(), e.source_ip, e.destination_ip, e.protocol,
                td.prediction if td else "", td.confidence if td else "", td.is_threat if td else False,
                ra.risk_score if ra else 0.0
            ])

    elif data_type == "anomalies":
        writer.writerow(["Event ID", "Timestamp", "Source IP", "Destination IP", "Anomaly Score", "Normalized Score", "Is Anomaly"])
        events = db.query(NetworkEvent).join(AnomalyDetection).limit(500).all()
        for e in events:
            ad = e.anomaly_detection
            writer.writerow([
                e.event_id, e.timestamp.isoformat(), e.source_ip, e.destination_ip,
                ad.anomaly_score if ad else "", ad.normalized_anomaly_score if ad else "",
                ad.is_anomaly if ad else False
            ])

    elif data_type == "audit":
        writer.writerow(["Audit ID", "Timestamp", "User ID", "Action", "Details", "Current Hash"])
        logs = db.query(AuditLog).order_by(AuditLog.id.asc()).limit(500).all()
        for l in logs:
            writer.writerow([l.audit_id, l.timestamp.isoformat(), l.user_id, l.action, l.details, l.current_hash])

    else:  # encryption
        writer.writerow(["File ID", "Original Filename", "Size Bytes", "Status", "Algorithm", "Created At"])
        files = db.query(EncryptedFile).all()
        for f in files:
            writer.writerow([f.file_id, f.original_filename, f.file_size_bytes, f.status, "AES-256-GCM", f.created_at.isoformat()])

    output.seek(0)
    filename = f"ciphershield_{data_type}_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/export/pdf")
def export_report_pdf(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Exports a professional PDF executive threat report using ReportLab."""
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    elements = []
    # Title
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=20,
        textColor=colors.HexColor('#1E3A8A'),
        spaceAfter=14
    )
    elements.append(Paragraph("CipherShield AI – SOC Threat & Security Audit Report", title_style))
    elements.append(Paragraph(f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')} | Auditor: {current_user.full_name} ({current_user.username})", styles['Normal']))
    elements.append(Spacer(1, 14))

    # Executive Summary Table
    total_events = db.query(NetworkEvent).count()
    threats = db.query(ThreatDetection).filter(ThreatDetection.is_threat == True).count()
    anomalies = db.query(AnomalyDetection).filter(AnomalyDetection.is_anomaly == True).count()
    files = db.query(EncryptedFile).count()

    summary_data = [
        ["Security Metric", "Value", "Status / Classification"],
        ["Total Network Flows Analysed", str(total_events), "Baseline Established"],
        ["Confirmed Threats (Random Forest)", str(threats), "Classified" if threats > 0 else "Clear"],
        ["Anomalies (Isolation Forest)", str(anomalies), "Deviation Alert" if anomalies > 0 else "Nominal"],
        ["Files Protected (AES-256-GCM)", str(files), "Authenticated & Sealed"],
    ]
    t = Table(summary_data, colWidths=[200, 100, 200])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1E293B')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 16))

    # Recent Alerts Table
    elements.append(Paragraph("Recent Critical & High-Risk Threat Events", styles['Heading2']))
    recent_events = db.query(NetworkEvent).limit(8).all()
    events_data = [["Event ID", "Source IP", "Destination IP", "Threat Class", "Risk Score"]]
    for e in recent_events:
        pred = e.threat_detection.prediction if e.threat_detection else "N/A"
        score = f"{e.risk_assessment.risk_score:.1f}" if e.risk_assessment else "0.0"
        events_data.append([e.event_id, e.source_ip, e.destination_ip, pred, score])

    t2 = Table(events_data, colWidths=[130, 95, 95, 100, 80])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3B82F6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    elements.append(t2)

    doc.build(elements)
    buffer.seek(0)

    filename = f"ciphershield_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
