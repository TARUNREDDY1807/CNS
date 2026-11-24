import os
import joblib
import numpy as np
from typing import Dict, Any, Tuple, List
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix, classification_report
from app.core.config import settings
from app.ml.dataset_loader import dataset_loader, DatasetLoader

MODEL_FILE = os.path.join(settings.MODEL_PATH, "random_forest.joblib")

class ThreatClassifierRF:
    """
    Supervised Random Forest Classifier for Network Intrusion Detection.
    """

    def __init__(self):
        self.model: RandomForestClassifier = None
        self.scaler = None
        self.classes_: List[str] = []
        self.metrics: Dict[str, Any] = {}
        self.is_loaded: bool = False

    def train_and_evaluate(self, n_estimators: int = 150, max_depth: int = 15, random_state: int = 42) -> Dict[str, Any]:
        """Trains the Random Forest model and computes full evaluation metrics."""
        loader = DatasetLoader()
        X_train, X_test, y_train, y_test, classes = loader.prepare_data(test_size=0.2, random_state=random_state)
        self.scaler = loader.scaler
        self.classes_ = classes

        rf = RandomForestClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            random_state=random_state,
            n_jobs=-1,
            class_weight="balanced"
        )
        rf.fit(X_train, y_train)
        self.model = rf

        # Predictions on holdout test set
        y_pred = rf.predict(X_test)
        acc = float(accuracy_score(y_test, y_pred))
        p, r, f1, _ = precision_recall_fscore_support(y_test, y_pred, average="weighted", zero_division=0)
        cm = confusion_matrix(y_test, y_pred, labels=classes).tolist()
        report = classification_report(y_test, y_pred, labels=classes, output_dict=True, zero_division=0)

        # Feature importances
        feature_names = [
            "src_port", "dst_port", "duration", "pkt_cnt", "bytes_tx",
            "pkt_len_mean", "tcp", "udp", "icmp", "syn", "ack", "fin", "rst", "psh"
        ]
        importances = dict(zip(feature_names, [round(float(v), 4) for v in rf.feature_importances_]))

        self.metrics = {
            "model_name": "Random Forest Classifier",
            "model_type": "Supervised Classifier",
            "accuracy": round(acc, 4),
            "precision": round(float(p), 4),
            "recall": round(float(r), 4),
            "f1_score": round(float(f1), 4),
            "confusion_matrix": cm,
            "classes": classes,
            "class_report": report,
            "feature_importances": importances,
            "train_size": len(X_train),
            "test_size": len(X_test),
        }

        # Serialize
        self.save_model()
        self.is_loaded = True
        return self.metrics

    def save_model(self, file_path: str = MODEL_FILE):
        """Serializes model, scaler, and classes via joblib."""
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        payload = {
            "model": self.model,
            "scaler": self.scaler,
            "classes": self.classes_,
            "metrics": self.metrics
        }
        joblib.dump(payload, file_path)

    def load_model(self, file_path: str = MODEL_FILE) -> bool:
        """Loads serialized model artifacts."""
        if not os.path.exists(file_path):
            return False
        payload = joblib.load(file_path)
        self.model = payload["model"]
        self.scaler = payload["scaler"]
        self.classes_ = payload["classes"]
        self.metrics = payload.get("metrics", {})
        self.is_loaded = True
        return True

    def predict_record(self, record_dict: Dict[str, Any]) -> Dict[str, Any]:
        """Predicts class and confidence for a single network flow record."""
        if not self.is_loaded and not self.load_model():
            # If not yet trained, trigger training
            self.train_and_evaluate()

        raw_features = DatasetLoader.extract_features_from_dict(record_dict)
        scaled_features = self.scaler.transform([raw_features])

        pred_class = self.model.predict(scaled_features)[0]
        probabilities = self.model.predict_proba(scaled_features)[0]
        class_idx = list(self.model.classes_).index(pred_class)
        confidence = float(probabilities[class_idx])

        is_threat = (pred_class != "Normal")

        return {
            "prediction": str(pred_class),
            "confidence": round(confidence, 4),
            "is_threat": is_threat,
            "probabilities": {str(cls_name): round(float(prob), 4) for cls_name, prob in zip(self.model.classes_, probabilities)},
            "model_version": "v1.0"
        }

rf_classifier = ThreatClassifierRF()
