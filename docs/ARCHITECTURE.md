# CipherShield AI – System Architecture & Technical Specifications

## 1. System Architecture Diagram

```
+-----------------------------------------------------------------------------------+
|                                React 18 Frontend                                  |
|   Tailwind CSS  •  Recharts  •  Lucide Icons  •  Axios Interceptors  •  Router    |
+-----------------------------------------------------------------------------------+
                                         │  HTTPS / REST APIs (JWT Bearer)
                                         ▼
+-----------------------------------------------------------------------------------+
|                                FastAPI Backend                                    |
|                                                                                   |
|  [ Auth Router ]      [ Threats Router ]      [ Encryption Router ]               |
|  [ Dashboard Router ] [ Anomalies Router ]    [ Investigations Router ]           |
|  [ Network Router ]   [ Risk Router ]         [ Audit & Policy Routers ]          |
+-----------------------------------------------------------------------------------+
        │                     │                          │                  │
        ▼                     ▼                          ▼                  ▼
+---------------+   +-------------------+    +--------------------+  +--------------+
| Scapy Capture |   | Machine Learning  |    | AES-256-GCM Vault  |  | SHA-256 Log  |
| Header Sniff  |   | • Random Forest   |    | • Unique Nonce     |  | Hash Chained |
| 5-Tuple Flows |   | • Isolation Forest|    | • 128-bit GMAC Tag |  | Audit Trail  |
| Aggregator    |   | • Risk Engine     |    | • Envelope KEK/DEK |  | Verifiable   |
+---------------+   +-------------------+    +--------------------+  +--------------+
        │                     │                          │                  │
        +─────────────────────┴──────────┬───────────────┴──────────────────+
                                         ▼
                            +--------------------------+
                            |     SQLite Database      |
                            |       (SQLAlchemy)       |
                            |  12 Normalized Entities  |
                            +--------------------------+
```

## 2. Database Schema (12 Tables)

1. `users`: Stores user accounts, bcrypt salted password hashes, and roles (`ADMIN`, `ANALYST`, `VIEWER`).
2. `network_events`: Stores 5-tuple network flows (`source_ip`, `destination_ip`, `source_port`, `destination_port`, `protocol`, `packet_count`, `bytes_transferred`, `flow_duration`).
3. `captured_packets`: Stores individual captured raw packet frame metadata from live Scapy sessions.
4. `threat_detections`: Stores Random Forest classification predictions and class confidence scores.
5. `anomaly_detections`: Stores Isolation Forest raw decision function values and normalized anomaly scores ($[0.0, 1.0]$).
6. `risk_assessments`: Stores composite risk scores ($0-100$), categories (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`), and contributing factor breakdowns.
7. `encrypted_files`: Stores metadata of protected files, original filenames, sizes, MIME types, and status.
8. `encryption_metadata`: Stores AES-256-GCM parameters: 96-bit base64 nonces, 128-bit base64 authentication tags, wrapped DEKs, and SHA-256 hashes.
9. `investigations`: Incident response tracking (`NEW`, `UNDER INVESTIGATION`, `RESOLVED`, `FALSE POSITIVE`).
10. `audit_logs`: Tamper-evident hash-chained logs with `prev_hash` and `current_hash`.
11. `security_policies`: Configurable risk policy enforcement matrix.
12. `model_versions`: Model registry storing parameters, training timestamps, and empirical evaluation metrics.

## 3. Cryptographic Envelope Encryption Flow

```
[Plaintext File] ──► SHA-256 Digest (Integrity)
        │
        ├──► Generate 256-bit DEK (os.urandom)
        ├──► Generate 96-bit Nonce (os.urandom)
        │
        ▼
[AES-256-GCM Encrypt] ──► Ciphertext + 128-bit Authentication Tag
        ▲
        │
  Wrap DEK with Master KEK (AES-256-GCM) ──► Wrapped DEK (Base64)
```
- Master KEK is read exclusively from `MASTER_KEK` environment variable.
- In decryption, DEK is unwrapped using Master KEK, and `AESGCM.decrypt` validates the GMAC authentication tag. If even 1 bit of ciphertext or tag is modified, `InvalidTag` is raised, decryption halts, and an audit alarm is recorded.
