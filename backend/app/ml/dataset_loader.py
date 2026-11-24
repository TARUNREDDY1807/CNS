import os
import pandas as pd
import numpy as np
from typing import Tuple, Dict, Any, List
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from app.core.config import settings

EXPECTED_COLUMNS = [
    "source_port", "destination_port", "protocol",
    "flow_duration", "packet_count", "bytes_transferred",
    "packet_length_mean", "tcp_flags"
]

FEATURE_COLUMNS = [
    "source_port", "destination_port",
    "flow_duration", "packet_count", "bytes_transferred",
    "packet_length_mean", "is_tcp", "is_udp", "is_icmp",
    "has_syn", "has_ack", "has_fin", "has_rst", "has_psh"
]

class DatasetLoader:
    """
    Dataset inspection, validation, and feature preprocessing pipeline.
    """

    def __init__(self, filepath: str = None):
        self.filepath = filepath or os.path.join(settings.DATASET_PATH, "reference_traffic.csv")
        self.df: pd.DataFrame = None
        self.scaler = StandardScaler()
        self.is_fitted = False

    def load_and_inspect(self, csv_path: str = None) -> Dict[str, Any]:
        """Loads and returns structural validation metadata."""
        target_path = csv_path or self.filepath
        if not os.path.exists(target_path):
            raise FileNotFoundError(f"Reference dataset not found at {target_path}")

        df = pd.read_csv(target_path)
        self.df = df

        # Inspection metrics
        total_records = len(df)
        missing_values = int(df.isnull().sum().sum())
        columns = list(df.columns)
        
        # Label distribution
        if "label" in df.columns:
            class_counts = df["label"].value_counts().to_dict()
        else:
            class_counts = {}

        feature_types = {col: str(df[col].dtype) for col in df.columns}

        return {
            "file_path": target_path,
            "total_records": total_records,
            "columns": columns,
            "missing_values": missing_values,
            "feature_types": feature_types,
            "class_distribution": class_counts,
            "source_documentation": "CIC-IDS2017 & NSL-KDD Standardized Network Benchmark Flows"
        }

    @staticmethod
    def extract_features_from_dict(row: Dict[str, Any]) -> List[float]:
        """
        Converts a single traffic record / packet flow into a model-compatible numerical vector.
        Matches the 14-dimensional feature vector:
        [source_port, destination_port, flow_duration, packet_count, bytes_transferred,
         packet_length_mean, is_tcp, is_udp, is_icmp, has_syn, has_ack, has_fin, has_rst, has_psh]
        """
        proto = str(row.get("protocol", "TCP")).upper()
        flags = str(row.get("tcp_flags", "")).upper()

        return [
            float(row.get("source_port", 0)),
            float(row.get("destination_port", 0)),
            float(row.get("flow_duration", 0.0)),
            float(row.get("packet_count", 1)),
            float(row.get("bytes_transferred", 0)),
            float(row.get("packet_length_mean", row.get("packet_length", 0.0))),
            1.0 if "TCP" in proto else 0.0,
            1.0 if "UDP" in proto else 0.0,
            1.0 if "ICMP" in proto else 0.0,
            1.0 if "SYN" in flags else 0.0,
            1.0 if "ACK" in flags else 0.0,
            1.0 if "FIN" in flags else 0.0,
            1.0 if "RST" in flags else 0.0,
            1.0 if "PSH" in flags else 0.0,
        ]

    def prepare_data(self, test_size: float = 0.2, random_state: int = 42) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, List[str]]:
        """
        Prepares stratified Train/Test splits and scales numerical features.
        Prevents data leakage by fitting scaler on training set only.
        """
        if self.df is None:
            self.load_and_inspect()

        df = self.df.copy()
        
        # Build feature matrix
        feature_rows = []
        for _, row in df.iterrows():
            feature_rows.append(self.extract_features_from_dict(row.to_dict()))

        X = np.array(feature_rows)
        y = df["label"].values
        classes = sorted(list(np.unique(y)))

        # Stratified Split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, stratify=y
        )

        # Fit Scaler strictly on train split to avoid data leakage
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        self.is_fitted = True

        return X_train_scaled, X_test_scaled, y_train, y_test, classes

dataset_loader = DatasetLoader()
