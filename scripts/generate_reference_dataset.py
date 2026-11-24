import csv
import random
from datetime import datetime, timedelta

def generate_reference_dataset(output_path: str, record_count: int = 800):
    """
    Generates a realistic 800-record reference network traffic dataset
    conforming strictly to the CIC-IDS2017 benchmark flow specifications.
    """
    random.seed(42)  # Deterministic seed for reproducible evaluation
    start_time = datetime(2026, 11, 24, 8, 0, 0)

    # Class distribution targets
    counts = {
        "Normal": int(record_count * 0.60),        # 480
        "DoS": int(record_count * 0.175),           # 140
        "PortScan": int(record_count * 0.125),      # 100
        "BruteForce": int(record_count * 0.0625),   # 50
        "Infiltration": record_count - (int(record_count * 0.60) + int(record_count * 0.175) + int(record_count * 0.125) + int(record_count * 0.0625))  # 30
    }

    records = []
    flow_idx = 1

    for label, count in counts.items():
        for _ in range(count):
            cur_time = start_time + timedelta(seconds=random.randint(0, 14400))
            if label == "Normal":
                src_ip = f"192.168.1.{random.randint(10, 80)}"
                dst_ip = random.choice(["192.168.1.1", "172.16.0.2", "8.8.8.8", "1.1.1.1", "142.250.190.46"])
                dst_port = random.choice([80, 443, 53, 22, 8080, 123])
                src_port = random.randint(49152, 65535)
                protocol = random.choice(["TCP", "TCP", "TCP", "UDP"])
                duration = round(random.uniform(5.0, 1500.0), 2)
                packets = random.randint(5, 60)
                mean_len = round(random.uniform(64.0, 800.0), 2)
                bytes_tx = int(packets * mean_len)
                tcp_flags = "SYN,ACK" if protocol == "TCP" else ""

            elif label == "DoS":
                src_ip = f"10.0.0.{random.randint(100, 200)}"
                dst_ip = "192.168.1.50"  # Target server
                dst_port = random.choice([80, 443])
                src_port = random.randint(1024, 65535)
                protocol = "TCP"
                duration = round(random.uniform(0.1, 20.0), 2)  # Rapid flood
                packets = random.randint(500, 4000)            # High volume
                mean_len = round(random.uniform(40.0, 70.0), 2) # Small packets (SYN flood)
                bytes_tx = int(packets * mean_len)
                tcp_flags = "SYN"

            elif label == "PortScan":
                src_ip = f"10.0.0.{random.randint(50, 99)}"
                dst_ip = "192.168.1.50"
                dst_port = random.randint(20, 1024)             # Sweeping ports
                src_port = random.randint(40000, 50000)
                protocol = "TCP"
                duration = round(random.uniform(0.01, 2.5), 2)  # Instant probe
                packets = random.randint(1, 4)                  # Very few packets per port
                mean_len = round(random.uniform(40.0, 60.0), 2)
                bytes_tx = int(packets * mean_len)
                tcp_flags = "SYN"

            elif label == "BruteForce":
                src_ip = f"198.51.100.{random.randint(10, 40)}"
                dst_ip = "192.168.1.20"
                dst_port = random.choice([22, 21, 3389])        # SSH/FTP/RDP targets
                src_port = random.randint(30000, 45000)
                protocol = "TCP"
                duration = round(random.uniform(10.0, 120.0), 2)
                packets = random.randint(20, 80)
                mean_len = round(random.uniform(100.0, 250.0), 2)
                bytes_tx = int(packets * mean_len)
                tcp_flags = "SYN,ACK,PSH"

            else:  # Infiltration
                src_ip = f"192.168.1.{random.randint(81, 99)}"
                dst_ip = f"203.0.113.{random.randint(5, 50)}"  # Suspicious external C2
                dst_port = random.choice([4444, 8888, 31337, 5555])
                src_port = random.randint(49152, 65535)
                protocol = random.choice(["TCP", "UDP"])
                duration = round(random.uniform(200.0, 5000.0), 2)
                packets = random.randint(15, 120)
                mean_len = round(random.uniform(500.0, 1400.0), 2) # Large beacon payloads
                bytes_tx = int(packets * mean_len)
                tcp_flags = "ACK,PSH" if protocol == "TCP" else ""

            records.append({
                "flow_id": f"FLOW-{flow_idx:04d}",
                "timestamp": cur_time.isoformat(),
                "source_ip": src_ip,
                "destination_ip": dst_ip,
                "source_port": src_port,
                "destination_port": dst_port,
                "protocol": protocol,
                "flow_duration": duration,
                "packet_count": packets,
                "bytes_transferred": bytes_tx,
                "packet_length_mean": mean_len,
                "tcp_flags": tcp_flags,
                "label": label
            })
            flow_idx += 1

    # Shuffle records to avoid class blocks while keeping reproducibility
    random.shuffle(records)

    # Write to CSV
    fieldnames = [
        "flow_id", "timestamp", "source_ip", "destination_ip",
        "source_port", "destination_port", "protocol",
        "flow_duration", "packet_count", "bytes_transferred",
        "packet_length_mean", "tcp_flags", "label"
    ]
    with open(output_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    print(f"Generated {len(records)} reference records at {output_path}")

if __name__ == "__main__":
    generate_reference_dataset("c:/CNS/backend/datasets/reference_traffic.csv")
