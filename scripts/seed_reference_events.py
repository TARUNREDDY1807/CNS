import sys
import os
import csv
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(backend_dir))

from datetime import datetime
from app.database.session import SessionLocal
from app.models.all_models import NetworkEvent, ThreatDetection, AnomalyDetection, RiskAssessment, Investigation, InvestigationStatus, RiskCategory
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector
from app.services.risk_engine import risk_engine
from app.core.config import settings

def seed_events(limit: int = 250):
    print(f"Loading and processing {limit} reference network flow records into SQLite...")
    csv_path = os.path.join(settings.DATASET_PATH, "reference_traffic.csv")
    if not os.path.exists(csv_path):
        print(f"Dataset not found at {csv_path}")
        return

    db = SessionLocal()
    rf_classifier.load_model()
    if_detector.load_model()

    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        count = 0
        for row in reader:
            if count >= limit:
                break
            
            event_id = f"EVT-REF-{row['flow_id']}"
            existing = db.query(NetworkEvent).filter(NetworkEvent.event_id == event_id).first()
            if existing:
                continue

            event_time = datetime.fromisoformat(row["timestamp"])
            net_event = NetworkEvent(
                event_id=event_id,
                timestamp=event_time,
                source_type="REFERENCE_DATASET",
                source_ip=row["source_ip"],
                destination_ip=row["destination_ip"],
                source_port=int(row["source_port"]),
                destination_port=int(row["destination_port"]),
                protocol=row["protocol"],
                packet_length=int(float(row["packet_length_mean"])),
                flow_duration=float(row["flow_duration"]),
                packet_count=int(row["packet_count"]),
                bytes_transferred=int(row["bytes_transferred"]),
                tcp_flags=row["tcp_flags"]
            )
            db.add(net_event)

            # Random Forest Threat Classification
            rf_res = rf_classifier.predict_record(row)
            td = ThreatDetection(
                event_id=event_id,
                model_name="RandomForestClassifier",
                model_version="v1.0",
                prediction=rf_res["prediction"],
                confidence=rf_res["confidence"],
                is_threat=rf_res["is_threat"]
            )
            db.add(td)

            # Isolation Forest Anomaly Detection
            if_res = if_detector.detect_record(row)
            ad = AnomalyDetection(
                event_id=event_id,
                model_name="IsolationForest",
                model_version="v1.0",
                is_anomaly=if_res["is_anomaly"],
                anomaly_score=if_res["anomaly_score"],
                normalized_anomaly_score=if_res["normalized_anomaly_score"]
            )
            db.add(ad)

            # Threat Risk Assessment
            risk_score, risk_cat, factors = risk_engine.calculate_risk(rf_res, if_res, row)
            ra = RiskAssessment(
                event_id=event_id,
                risk_score=risk_score,
                risk_category=risk_cat,
                contributing_factors=str(factors)
            )
            db.add(ra)

            # Open sample investigation for High or Critical threats
            if risk_cat in [RiskCategory.HIGH, RiskCategory.CRITICAL] and count % 5 == 0:
                inv = Investigation(
                    investigation_id=f"INV-{row['flow_id']}",
                    event_id=event_id,
                    status=InvestigationStatus.NEW if count % 2 == 0 else InvestigationStatus.UNDER_INVESTIGATION,
                    severity=risk_cat,
                    title=f"Automated Alert: {rf_res['prediction']} Detected on Port {row['destination_port']}",
                    notes=f"Flagged by Random Forest (Confidence: {rf_res['confidence']:.2f}) and Isolation Forest (Norm Score: {if_res['normalized_anomaly_score']:.2f})."
                )
                db.add(inv)

            count += 1

        db.commit()
        db.close()
        print(f"Successfully loaded and analyzed {count} events in SQLite database!")

if __name__ == "__main__":
    seed_events(250)
