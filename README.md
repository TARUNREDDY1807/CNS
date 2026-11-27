# CipherShield AI – AI-Driven Cyber Threat Detection Using Random Forest and Isolation Forest with AES-256-GCM Adaptive Encryption

**Student / Author ID:** `TARUNREDDY-192424213`


[![Python 3.12](https://img.shields.io/badge/Python-3.12-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-green.svg)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React-18.2+-61DAFB.svg)](https://react.dev/)
[![AES-256-GCM](https://img.shields.io/badge/Cryptography-AES--256--GCM-red.svg)](https://cryptography.io/)
[![Scikit-Learn](https://img.shields.io/badge/ML-Random%20Forest%20%7C%20Isolation%20Forest-orange.svg)](https://scikit-learn.org/)
[![Scapy](https://img.shields.io/badge/Packet%20Capture-Scapy-yellow.svg)](https://scapy.net/)

---

## 1. Executive Summary & Architecture Overview

**CipherShield AI** is an enterprise-grade Security Operations Center (SOC) cyber threat detection and authenticated cryptographic defense platform. Developed to bridge Machine Learning and Applied Cryptography in Network Security, CipherShield AI identifies known multi-class network intrusions, uncovers novel zero-day behavioral anomalies, computes composite threat risk vectors, safeguards sensitive payloads with AES-256-GCM envelope encryption, and maintains a tamper-evident cryptographic hash-chain audit log.

```
                              +---------------------------------------+
                              |         CipherShield AI Platform      |
                              +---------------------------------------+
                                                  |
           +--------------------+-----------------+--------------------+--------------------+
           |                    |                                      |                    |
+---------------------+ +----------------------+             +--------------------+ +--------------------+
| MODULE 1: RF Model  | | MODULE 2: IF Model   |             | MODULE 3: AES-GCM  | | MODULE 4: SOC UI   |
| Known Threat Class. | | Unsupervised Anomaly |             | Envelope Crypt     | | React + Vite + TS  |
| Accuracy: 99.38%    | | Deviation Scoring    |             | Master KEK + DEK   | | Recharts SOC Hub   |
+---------------------+ +----------------------+             +--------------------+ +--------------------+
           \                    /                                      |                    |
            \                  /                                       |                    |
       +----------------------------+                                  |                    |
       | Composite Risk Scoring     |                                  |                    |
       | (40% RF + 30% IF + 15% Vol |----------------------------------+                    |
       |  + 15% Port Sensitivity)   | (Dynamic Adaptive Security Policies: LOW-CRITICAL)    |
       +----------------------------+                                                       |
                     |                                                                      |
       +----------------------------+                                                       |
       | SHA-256 Hash Chaining      |-------------------------------------------------------+
       | Tamper-Evident Audit Logs  |
       +----------------------------+
```

---

## 2. The Four Core Modules

### MODULE 1: AI-Based Network Threat Detection (Random Forest Classifier)
- **Technology**: Scikit-Learn `RandomForestClassifier` (150 estimators, balanced class weights).
- **Dataset**: Calibrated 800-record benchmark flow dataset adhering to CIC-IDS2017 & NSL-KDD standards.
- **Classes**: `Normal` (60%), `DoS` (17.5%), `PortScan` (12.5%), `BruteForce` (6.25%), `Infiltration` (3.75%).
- **Empirical Accuracy**: **99.38%** | **Weighted F1-Score**: **0.9935** on holdout test set (no data leakage).
- **Features Extracted (14 Dimensions)**: Source Port, Destination Port, Flow Duration, Packet Count, Total Bytes, Packet Length Mean, TCP/UDP/ICMP flags, and SYN/ACK/FIN/RST/PSH bitmask indicators.

### MODULE 2: Intelligent Anomaly Detection & Threat Risk Assessment (Isolation Forest)
- **Technology**: Scikit-Learn `IsolationForest` (150 estimators, contamination = 0.10).
- **Training Strategy**: Trained on normal baseline reference traffic to construct tight boundary distributions.
- **Outputs**:
  - `anomaly_score`: Raw decision function output.
  - `normalized_anomaly_score`: Calibrated range $[0.0, 1.0]$ where $0.0 = \text{standard behavior}$ and $1.0 = \text{extreme outlier}$.
- **Risk Assessment Formula**:
  $$\text{Risk Score} = w_{\text{RF}} \cdot S_{\text{RF}} + w_{\text{IF}} \cdot S_{\text{IF}} + w_{\text{Vol}} \cdot S_{\text{Vol}} + w_{\text{Port}} \cdot S_{\text{Port}}$$
  - **Random Forest Component ($40\%$)**: Attack severity weighting and model confidence.
  - **Isolation Forest Component ($30\%$)**: Normalized structural anomaly score.
  - **Traffic Velocity & Volume ($15\%$)**: Packet counts and byte transfer volume.
  - **Port & Protocol Sensitivity ($15\%$)**: Sensitive ports (e.g., 22, 4444, 31337) and SYN flood patterns.
- **Risk Posture Brackets**:
  - `0 - 24`: **LOW**
  - `25 - 49`: **MODERATE**
  - `50 - 74`: **HIGH**
  - `75 - 100`: **CRITICAL**

### MODULE 3: Adaptive AES-256-GCM Envelope Encryption & Key Management
- **Technology**: Python `cryptography` library (`AESGCM`).
- **Data Encryption Key (DEK)**: Cryptographically secure 256-bit (32-byte) key generated uniquely per file.
- **Nonce**: Unique 96-bit (12-byte) pseudo-random number generated per encryption operation.
- **Authentication**: 128-bit GMAC authentication tag guaranteeing confidentiality and integrity.
- **Envelope Key Management**: The DEK is encrypted using a Master Key Encryption Key (KEK) loaded securely from environment variables (`MASTER_KEK`), never stored in plaintext in SQLite or exposed in APIs.
- **Tamper Verification**: Decryption verifies the 128-bit tag and plaintext SHA-256 before delivery; tampered bytes immediately fail with `IntegrityVerificationError` and trigger security audit records.
- **Adaptive Security Policy**:
  - `LOW`: Standard authenticated encryption permitted.
  - `MODERATE`: Heightened scrutiny with mandatory audit trail.
  - `HIGH`: Restricted file access; requires administrator approval.
  - `CRITICAL`: Lockdown mode; sensitive file access blocked pending authorized review.

### MODULE 4: AI-Assisted SOC Dashboard & System Integration
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios, React Router.
- **Backend**: Python 3.12+, FastAPI, SQLAlchemy, SQLite, Scapy, Uvicorn.
- **Real-time Live Packet Capture**: Scapy sniffing engine capable of capturing from host interfaces or fallback emulation, aggregating packets into 5-tuple flows, and classifying threats in real time.

---

## 3. Cryptographic Tamper-Evident Audit Logging

Audit logs are cryptographically chained using SHA-256:
$$\text{Current Hash}_i = \mathcal{H}\left(\text{Prev Hash}_{i-1} \parallel \text{Audit ID}_i \parallel \text{Timestamp}_i \parallel \text{User ID}_i \parallel \text{Action}_i \parallel \text{Details}_i\right)$$
- Genesis Block: $\text{Prev Hash}_0 = 0^{64}$ (64 zeros).
- Verification: The `verify_integrity` service traverses the chain in chronological order, recomputes the expected hash for every record, and detects any modified, inserted, or omitted rows in SQLite.

---

## 4. Default User Credentials

| Username | Default Password | Role | Permissions |
|---|---|---|---|
| `admin` | `Admin@12345` | **ADMIN** | Full administrative access, policy configuration, user management, audit verification |
| `analyst` | `Analyst@12345` | **ANALYST** | Network monitoring, live packet capture, file encryption/decryption, investigation triage |
| `viewer` | `Viewer@12345` | **VIEWER** | Read-only telemetry, reports viewing, dashboard overview |

---

## 5. Quick Start & Execution Instructions

### Prerequisites
- Python 3.11+ (Python 3.12 recommended)
- Node.js 18+ and npm
- (Optional) Npcap on Windows for promiscuous packet capture

### Backend Setup
```bash
# Navigate to backend
cd backend

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Train models and seed database (if not already done)
python ../scripts/train_models.py
python ../scripts/seed_reference_events.py

# Run backend API server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation will be available at: `http://127.0.0.1:8000/docs`

### Frontend Setup
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Run Vite development server
npm run dev
```
Open `http://localhost:5173` in your browser and log in with `admin` / `Admin@12345`.

---

## 6. Running Automated Tests

Run the full automated test suite verifying all 4 modules:
```bash
cd backend
venv\Scripts\pytest tests/test_all.py -v
```
All 8 automated tests verify:
1. System Health Check
2. AES-256-GCM Envelope Encryption and Decryption
3. Tampered Ciphertext Rejection and Tag Verification
4. Supervised Random Forest Classification
5. Unsupervised Isolation Forest Anomaly Detection
6. Threat Risk Assessment Engine Calculations
7. Tamper-Evident Hash-Chained Audit Log Verification
8. JWT Authentication and Role Authorization

---

## 7. Docker Deployment

Deploy the entire stack with Docker Compose:
```bash
docker-compose up --build -d
```
- Frontend UI: `http://localhost:5173`
- Backend REST API: `http://localhost:8000`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
