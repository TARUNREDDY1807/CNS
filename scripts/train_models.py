import sys
import os
import json
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(backend_dir))

from app.core.config import settings
from app.database.session import engine, Base, SessionLocal
from app.models.all_models import User, UserRole, SecurityPolicy, ModelVersion
from app.security.auth import get_password_hash
from app.security.policy_engine import AdaptiveSecurityPolicyEngine
from app.ml.random_forest.rf_classifier import ThreatClassifierRF
from app.ml.isolation_forest.if_detector import AnomalyDetectorIF
from app.audit.audit_service import audit_service

def init_db_and_seed():
    print("[1/4] Initializing SQLite database schema...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Seed Default Users
    users_data = [
        ("admin", "admin@ciphershield.ai", "Admin@12345", "SOC Security Administrator", UserRole.ADMIN),
        ("analyst", "analyst@ciphershield.ai", "Analyst@12345", "Tier 2 SOC Threat Analyst", UserRole.ANALYST),
        ("viewer", "viewer@ciphershield.ai", "Viewer@12345", "Security Auditor / Viewer", UserRole.VIEWER),
    ]

    for username, email, pwd, name, role in users_data:
        existing = db.query(User).filter(User.username == username).first()
        if not existing:
            u = User(
                username=username,
                email=email,
                hashed_password=get_password_hash(pwd),
                full_name=name,
                role=role,
                is_active=True
            )
            db.add(u)
            print(f"  Created user: {username} ({role.value})")

    db.commit()

    # Seed Default Security Policies
    print("[2/4] Seeding Adaptive Security Policies...")
    AdaptiveSecurityPolicyEngine.seed_default_policies(db)

    # Initial Audit Genesis Record
    audit_service.log_event(
        db=db,
        action="SYSTEM_INIT",
        user_id=None,
        details="CipherShield AI Security Database & Policies initialized successfully."
    )

    db.close()

def train_all_models():
    print("[3/4] Training Random Forest Classifier...")
    rf = ThreatClassifierRF()
    rf_metrics = rf.train_and_evaluate(n_estimators=150, max_depth=15)
    print(f"  Random Forest Accuracy: {rf_metrics['accuracy'] * 100:.2f}% | F1-Score: {rf_metrics['f1_score']:.4f}")
    print(f"  Confusion Matrix: {rf_metrics['confusion_matrix']}")

    print("[4/4] Training Isolation Forest Anomaly Detector...")
    if_det = AnomalyDetectorIF()
    if_metrics = if_det.train_and_evaluate(contamination=0.10)
    print(f"  Isolation Forest Baseline: {if_metrics['total_records_analysed']} records analysed.")
    print(f"  Anomalies identified: {if_metrics['anomalies_detected']} ({if_metrics['anomaly_percentage']}%)")

    # Record model versions in database
    db = SessionLocal()
    # Save RF version
    rf_version = ModelVersion(
        model_type="RANDOM_FOREST",
        version="v1.0",
        file_path=os.path.join(settings.MODEL_PATH, "random_forest.joblib"),
        accuracy=rf_metrics["accuracy"],
        precision=rf_metrics["precision"],
        recall=rf_metrics["recall"],
        f1_score=rf_metrics["f1_score"],
        parameters=json.dumps({"n_estimators": 150, "max_depth": 15}),
        metrics=json.dumps(rf_metrics),
        is_active=True
    )
    db.add(rf_version)

    # Save IF version
    if_version = ModelVersion(
        model_type="ISOLATION_FOREST",
        version="v1.0",
        file_path=os.path.join(settings.MODEL_PATH, "isolation_forest.joblib"),
        accuracy=None,
        precision=None,
        recall=None,
        f1_score=None,
        parameters=json.dumps({"contamination": 0.10, "n_estimators": 150}),
        metrics=json.dumps(if_metrics),
        is_active=True
    )
    db.add(if_version)
    db.commit()

    audit_service.log_event(
        db=db,
        action="MODELS_TRAINED",
        user_id=None,
        details={"rf_accuracy": rf_metrics["accuracy"], "if_anomalies": if_metrics["anomalies_detected"]}
    )
    db.close()
    print("All models successfully trained, evaluated, and saved!")

if __name__ == "__main__":
    init_db_and_seed()
    train_all_models()
