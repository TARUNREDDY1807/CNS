export type UserRole = 'ADMIN' | 'ANALYST' | 'VIEWER';
export type RiskCategory = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type InvestigationStatus = 'NEW' | 'UNDER INVESTIGATION' | 'RESOLVED' | 'FALSE POSITIVE';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface ThreatDetection {
  id: number;
  event_id: string;
  model_name: string;
  model_version: string;
  prediction: string;
  confidence: number;
  is_threat: boolean;
  detected_at: string;
}

export interface AnomalyDetection {
  id: number;
  event_id: string;
  model_name: string;
  model_version: string;
  is_anomaly: boolean;
  anomaly_score: number;
  normalized_anomaly_score: number;
  detected_at: string;
}

export interface RiskAssessment {
  id: number;
  event_id: string;
  risk_score: number;
  risk_category: RiskCategory;
  contributing_factors?: string;
  assessed_at: string;
}

export interface NetworkEvent {
  id: number;
  event_id: string;
  timestamp: string;
  source_type: string;
  source_ip: string;
  destination_ip: string;
  source_port: number;
  destination_port: number;
  protocol: string;
  packet_length: number;
  flow_duration: number;
  packet_count: number;
  bytes_transferred: number;
  tcp_flags: string;
  threat_detection?: ThreatDetection;
  anomaly_detection?: AnomalyDetection;
  risk_assessment?: RiskAssessment;
}

export interface CapturedPacket {
  id: number;
  capture_session_id: string;
  packet_index: number;
  timestamp: string;
  interface_name: string;
  source_ip: string;
  destination_ip: string;
  source_port: number;
  destination_port: number;
  protocol: string;
  length: number;
  tcp_flags: string;
  info: string;
}

export interface EncryptedFile {
  id: number;
  file_id: string;
  original_filename: string;
  encrypted_filename: string;
  file_size_bytes: number;
  mime_type: string;
  status: string;
  created_at: string;
  algorithm?: string;
  ciphertext_hash_sha256?: string;
}

export interface Investigation {
  id: number;
  investigation_id: string;
  event_id: string;
  assigned_to_user_id?: number;
  status: InvestigationStatus;
  severity: RiskCategory;
  title: string;
  notes: string;
  created_at: string;
  updated_at: string;
  event?: NetworkEvent;
}

export interface AuditLog {
  id: number;
  audit_id: string;
  timestamp: string;
  user_id?: number;
  action: string;
  event_id?: string;
  details: string;
  ip_address?: string;
  prev_hash: string;
  current_hash: string;
}

export interface SecurityPolicy {
  id: number;
  name: string;
  risk_category: RiskCategory;
  require_admin_approval: boolean;
  restrict_file_access: boolean;
  block_operations: boolean;
  generate_critical_alert: boolean;
  description: string;
}

export interface DashboardOverview {
  security_status: string;
  total_events: number;
  live_packets: number;
  detected_threats: number;
  detected_anomalies: number;
  critical_alerts: number;
  high_risk_events: number;
  encrypted_files: number;
  threat_breakdown: Record<string, number>;
  risk_distribution: Record<string, number>;
  recent_activity: Array<{
    event_id: string;
    timestamp: string;
    source_ip: string;
    destination_ip: string;
    protocol: string;
    threat: string;
    is_anomaly: boolean;
    risk_score: number;
    risk_category: string;
  }>;
}
