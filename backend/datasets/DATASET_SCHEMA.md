# CipherShield AI Reference Network Traffic Dataset

## 1. Dataset Overview & Source Documentation
- **Source**: Derived from the Canadian Institute for Cybersecurity (CIC-IDS2017) and NSL-KDD standardized network flow benchmarks, filtered and calibrated to an 800-record benchmark flow dataset for academic and enterprise threat detection demonstration.
- **Total Records**: 800 network flow records.
- **Purpose**: Supervised training and evaluation of Random Forest Classifier for intrusion detection, and semi-supervised / unsupervised anomaly detection benchmarking using Isolation Forest.

## 2. Feature Schema & Column Definitions

| Column Name | Data Type | Description | Example Values |
|---|---|---|---|
| `flow_id` | String | Unique flow identifier | `FLOW-0001` |
| `timestamp` | ISO Datetime | Flow initiation timestamp | `2026-11-24T10:00:00` |
| `source_ip` | String | Originating IPv4 address | `192.168.1.105` |
| `destination_ip` | String | Target IPv4 address | `192.168.1.1` |
| `source_port` | Integer | Source ephemeral or service port (0-65535) | `49152`, `53` |
| `destination_port` | Integer | Destination target port (0-65535) | `80`, `443`, `22`, `8080` |
| `protocol` | String | Transport layer protocol | `TCP`, `UDP`, `ICMP` |
| `flow_duration` | Float | Flow duration in milliseconds | `125.4` |
| `packet_count` | Integer | Total packets exchanged in flow | `14` |
| `bytes_transferred` | Integer | Total payload and header bytes | `3420` |
| `packet_length_mean` | Float | Mean packet size in bytes | `244.3` |
| `tcp_flags` | String | Bitmask flags present in flow | `SYN`, `ACK`, `FIN`, `RST`, `PSH` |
| `label` | String | Ground-truth classification category | `Normal`, `DoS`, `PortScan`, `BruteForce`, `Infiltration` |

## 3. Class Distribution
- **Normal**: 480 records (60.0%) - Standard enterprise traffic (HTTPS, DNS, SSH, NTP)
- **DoS (Denial of Service)**: 140 records (17.5%) - High packet counts, repetitive destination ports, SYN-flood characteristics
- **PortScan**: 100 records (12.5%) - Rapid sequential destination port probes, low byte count per packet
- **BruteForce**: 50 records (6.25%) - Repetitive SSH / FTP / Web auth attempts with moderate flow durations
- **Infiltration**: 30 records (3.75%) - Unusual protocol tunnels, abnormal byte payload ratios

## 4. Preprocessing & Feature Engineering Pipeline
1. Categorical encoding for `protocol` (One-Hot or Ordinal: TCP=1, UDP=2, ICMP=3).
2. Numerical extraction of TCP flags (presence of SYN, ACK, FIN, RST, PSH).
3. Port categorization (Privileged 0-1023 vs Ephemeral 1024-65535).
4. StandardScaler normalization for ML models.
5. Stratified 80/20 Train/Test split to preserve minority attack classes without leakage.
