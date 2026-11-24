from typing import Dict, Any, Tuple
from app.core.config import settings
from app.models.all_models import RiskCategory

class RiskAssessmentEngine:
    """
    Threat Risk Scoring Engine.
    
    Combines:
    1. Random Forest Threat Classification (Weight: 40%)
    2. Isolation Forest Anomaly Detection (Weight: 30%)
    3. Network Volume & Packet Velocity (Weight: 15%)
    4. Port & Protocol Sensitivity (Weight: 15%)
    
    Total Score: 0 - 100
    - 0-24: LOW
    - 25-49: MODERATE
    - 50-74: HIGH
    - 75-100: CRITICAL
    """

    # High-value / sensitive attack vector ports
    SENSITIVE_PORTS = {21, 22, 23, 25, 53, 80, 443, 445, 1433, 3306, 3389, 4444, 8080, 31337}

    @classmethod
    def calculate_risk(
        cls,
        rf_result: Dict[str, Any],
        if_result: Dict[str, Any],
        traffic_data: Dict[str, Any]
    ) -> Tuple[float, RiskCategory, Dict[str, Any]]:
        """
        Calculates a composite threat risk score and returns category and factor breakdown.
        """
        # Factor 1: Random Forest Threat Contribution (0 - 40 pts)
        rf_pred = rf_result.get("prediction", "Normal")
        rf_conf = float(rf_result.get("confidence", 0.5))
        
        if rf_pred == "Normal":
            rf_score = (1.0 - rf_conf) * 10.0  # Max 10 pts if normal confidence is low
        elif rf_pred in ["Infiltration", "Botnet"]:
            rf_score = 30.0 + (rf_conf * 10.0) # 30 - 40 pts
        elif rf_pred in ["DoS", "BruteForce"]:
            rf_score = 25.0 + (rf_conf * 12.0) # 25 - 37 pts
        elif rf_pred == "PortScan":
            rf_score = 20.0 + (rf_conf * 10.0) # 20 - 30 pts
        else:
            rf_score = 20.0 * rf_conf

        rf_score = min(40.0, max(0.0, rf_score))

        # Factor 2: Isolation Forest Anomaly Contribution (0 - 30 pts)
        # Uses normalized anomaly score (0.0 to 1.0)
        norm_anomaly = float(if_result.get("normalized_anomaly_score", 0.0))
        is_anomaly = bool(if_result.get("is_anomaly", False))
        
        if_score = norm_anomaly * 25.0
        if is_anomaly:
            if_score += 5.0
        if_score = min(30.0, max(0.0, if_score))

        # Factor 3: Packet Volume & Byte Velocity (0 - 15 pts)
        packet_count = int(traffic_data.get("packet_count", 1))
        bytes_tx = int(traffic_data.get("bytes_transferred", 0))

        volume_score = 0.0
        if packet_count > 2000:
            volume_score += 10.0
        elif packet_count > 500:
            volume_score += 6.0
        elif packet_count > 100:
            volume_score += 3.0

        if bytes_tx > 500000:
            volume_score += 5.0
        elif bytes_tx > 50000:
            volume_score += 3.0
        elif bytes_tx > 10000:
            volume_score += 1.0

        volume_score = min(15.0, volume_score)

        # Factor 4: Port & Protocol Sensitivity (0 - 15 pts)
        dst_port = int(traffic_data.get("destination_port", 0))
        flags = str(traffic_data.get("tcp_flags", ""))

        port_score = 0.0
        if dst_port in {4444, 31337, 5555, 8888}:
            port_score += 15.0  # Known malicious backdoor/C2 ports
        elif dst_port in {21, 22, 23, 3389}:
            port_score += 8.0   # Remote management ports
        elif dst_port in cls.SENSITIVE_PORTS:
            port_score += 4.0

        # Aggressive TCP flag anomalies (e.g., SYN flood without ACK)
        if "SYN" in flags and "ACK" not in flags and packet_count > 100:
            port_score += 5.0

        port_score = min(15.0, port_score)

        # Total Composite Risk Score (0 - 100)
        total_risk = round(rf_score + if_score + volume_score + port_score, 1)
        total_risk = min(100.0, max(0.0, total_risk))

        # Classify into standard risk brackets
        if total_risk >= settings.RISK_THRESHOLD_CRITICAL:
            category = RiskCategory.CRITICAL
        elif total_risk >= settings.RISK_THRESHOLD_HIGH:
            category = RiskCategory.HIGH
        elif total_risk >= settings.RISK_THRESHOLD_MODERATE:
            category = RiskCategory.MODERATE
        else:
            category = RiskCategory.LOW

        factors = {
            "random_forest_component": round(rf_score, 1),
            "isolation_forest_component": round(if_score, 1),
            "traffic_volume_component": round(volume_score, 1),
            "port_protocol_component": round(port_score, 1),
            "total_risk_score": total_risk,
            "category": category.value
        }

        return total_risk, category, factors

risk_engine = RiskAssessmentEngine()
