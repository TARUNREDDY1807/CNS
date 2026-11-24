import os
import joblib
import numpy as np
from typing import Dict, Any, List
from sklearn.ensemble import IsolationForest
from app.core.config import settings
from app.ml.dataset_loader import DatasetLoader

MODEL_FILE = os.path.join(settings.MODEL_PATH, "isolation_forest.joblib")

class AnomalyDetectorIF:
    """
    Unsupervised Isolation Forest Anomaly Detector.
    
    Identifies zero-day deviations and anomalous network flow behaviors.
    Generates:
    1. is_anomaly (bool)
    2. raw_score: float (decision_function output)
    3. normalized_score: float (0.0 = completely normal, 1.0 = highly anomalous)
    """

    def __init__(self):
        self.model: IsolationForest = None
        self.scaler = None
        self.contamination: float = settings.ANOMALY_CONTAMINATION
        self.metrics: Dict[str, Any] = {}
        self.is_loaded: bool = False

    def train_and_evaluate(self, contamination: float = 0.10, random_state: int = 42) -> Dict[str, Any]:
        """
        Trains Isolation Forest primarily on Normal baseline network flows
        to establish standard baseline behavior.
        """
        self.contamination = contamination
        loader = DatasetLoader()
        loader.load_and_inspect()

        # Isolate Normal records for baseline training
        normal_df = loader.df[loader.df["label"] == "Normal"]
        feature_rows = [loader.extract_features_from_dict(row.to_dict()) for _, row in normal_df.iterrows()]
        X_normal = np.array(feature_rows)

        # Scale features
        X_normal_scaled = loader.scaler.fit_transform(X_normal)
        self.scaler = loader.scaler

        # Fit Isolation Forest
        clf = IsolationForest(
            n_estimators=150,
            contamination=self.contamination,
            random_state=random_state,
            n_jobs=-1
        )
        clf.fit(X_normal_scaled)
        self.model = clf

        # Evaluate across the full benchmark dataset (all 800 records)
        all_features = np.array([loader.extract_features_from_dict(r.to_dict()) for _, r in loader.df.iterrows()])
        all_scaled = self.scaler.transform(all_features)
        predictions = clf.predict(all_scaled)  # +1 for normal, -1 for anomaly
        scores = clf.decision_function(all_scaled)

        anomalies_count = int(np.sum(predictions == -1))
        normal_count = int(np.sum(predictions == 1))
        total = len(predictions)
        anomaly_pct = round((anomalies_count / total) * 100, 2)

        self.metrics = {
            "model_name": "Isolation Forest",
            "model_type": "Unsupervised Anomaly Detector",
            "total_records_analysed": total,
            "anomalies_detected": anomalies_count,
            "normal_events": normal_count,
            "anomaly_percentage": anomaly_pct,
            "contamination": self.contamination,
            "score_min": round(float(np.min(scores)), 4),
            "score_max": round(float(np.max(scores)), 4),
            "score_mean": round(float(np.mean(scores)), 4),
        }

        self.save_model()
        self.is_loaded = True
        return self.metrics

    def save_model(self, file_path: str = MODEL_FILE):
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        payload = {
            "model": self.model,
            "scaler": self.scaler,
            "contamination": self.contamination,
            "metrics": self.metrics
        }
        joblib.dump(payload, file_path)

    def load_model(self, file_path: str = MODEL_FILE) -> bool:
        if not os.path.exists(file_path):
            return False
        payload = joblib.load(file_path)
        self.model = payload["model"]
        self.scaler = payload["scaler"]
        self.contamination = payload.get("contamination", settings.ANOMALY_CONTAMINATION)
        self.metrics = payload.get("metrics", {})
        self.is_loaded = True
        return True

    def detect_record(self, record_dict: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs anomaly detection on a single flow record.
        Returns:
          - is_anomaly (bool)
          - anomaly_score (raw decision function)
          - normalized_score (0.0 to 1.0, where higher is more anomalous)
        """
        if not self.is_loaded and not self.load_model():
            self.train_and_evaluate()

        raw_features = DatasetLoader.extract_features_from_dict(record_dict)
        scaled_features = self.scaler.transform([raw_features])

        pred = self.model.predict(scaled_features)[0]  # 1: normal, -1: anomaly
        raw_score = float(self.model.decision_function(scaled_features)[0])

        # Normalize score: decision_function typically ranges from ~ -0.35 (extreme anomaly) to +0.25 (very normal)
        # We invert and map so that severe anomalies reach close to 1.0, while normal traffic sits near 0.0
        normalized_score = max(0.0, min(1.0, float(0.5 - (raw_score * 1.8))))

        return {
            "is_anomaly": bool(pred == -1),
            "anomaly_score": round(raw_score, 4),
            "normalized_anomaly_score": round(normalized_score, 4),
            "model_version": "v1.0"
        }

if_detector = AnomalyDetectorIF()
