import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Activity,
  Crosshair,
  Compass,
  Lock,
  Radio,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  TrendingUp,
  Cpu
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import api from '../services/api';
import { DashboardOverview } from '../types';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [trafficTelemetry, setTrafficTelemetry] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [overviewRes, trafficRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/dashboard/traffic')
      ]);
      setData(overviewRes.data);
      setTrafficTelemetry(trafficRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 8000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96 text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-blue-500" />
        INITIALIZING REAL-TIME SOC TELEMETRY...
      </div>
    );
  }

  // Format data for Threat Breakdown Bar Chart
  const threatChartData = Object.entries(data.threat_breakdown).map(([name, count]) => ({
    name,
    count
  }));

  // Format data for Risk Pie Chart
  const riskColors: Record<string, string> = {
    LOW: '#10B981',
    MODERATE: '#F59E0B',
    HIGH: '#F97316',
    CRITICAL: '#EF4444'
  };
  const riskPieData = Object.entries(data.risk_distribution).map(([name, value]) => ({
    name,
    value,
    color: riskColors[name] || '#64748B'
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-mono text-emerald-400 tracking-wider font-semibold">
              LIVE SOC THREAT MONITOR
            </span>
          </div>
          <h1 className="text-xl font-bold text-white mt-1">
            Global Network Posture: <span className="text-cyan-400">{data.security_status}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Random Forest Intrusion Classification • Isolation Forest Anomaly Analysis • AES-256-GCM Adaptive Vault
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition-colors border border-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Telemetry</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Events */}
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase">Network Events</span>
            <Activity className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">{data.total_events}</div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">Real-time & benchmark flows</p>
        </div>

        {/* Confirmed Threats */}
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase">Random Forest Threats</span>
            <Crosshair className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-orange-400">{data.detected_threats}</div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">Known attack signatures</p>
        </div>

        {/* Anomalies */}
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase">Isolation Forest Anomalies</span>
            <Compass className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-purple-400">{data.detected_anomalies}</div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">Zero-day behavioral deviations</p>
        </div>

        {/* Encrypted Files */}
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase">AES-256-GCM Vault</span>
            <Lock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">{data.encrypted_files}</div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">Sealed with envelope keys</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Network Traffic Activity Time-series */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Network Flow Telemetry (Packets & Bytes)
              </h2>
              <p className="text-xs text-slate-400">Time-series flow traffic processed by CipherShield AI</p>
            </div>
            <div className="flex items-center space-x-3 text-[11px] font-mono">
              <span className="flex items-center text-blue-400">
                <span className="w-2 h-2 rounded-full bg-blue-500 mr-1.5"></span>
                Packets
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trafficTelemetry}>
                <defs>
                  <linearGradient id="packetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="time" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="packets" stroke="#3B82F6" fillOpacity={1} fill="url(#packetGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Threat Distribution Pie Chart */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-1">
              Risk Posture Breakdown
            </h2>
            <p className="text-xs text-slate-400 mb-4">Assessed severity across LOW, MODERATE, HIGH, CRITICAL</p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {riskPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-3 border-t border-slate-800">
            {riskPieData.map((d) => (
              <div key={d.name} className="flex items-center justify-between p-1.5 rounded bg-slate-800/40">
                <span className="flex items-center text-slate-300">
                  <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: d.color }}></span>
                  {d.name}
                </span>
                <span className="font-bold text-white">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row: Attack Category Bar Chart & Recent SOC Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attack Category Classification */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-1">
            Random Forest Attack Classification
          </h2>
          <p className="text-xs text-slate-400 mb-4">Confirmed threat counts by classification category</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={threatChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Bar dataKey="count" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Security Activity Table */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-1">
              Recent Threat Detections
            </h2>
            <p className="text-xs text-slate-400 mb-3">Live events analyzed by CipherShield engines</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500">
                    <th className="pb-2">Event ID</th>
                    <th className="pb-2">Source IP</th>
                    <th className="pb-2">Threat</th>
                    <th className="pb-2 text-right">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.recent_activity.slice(0, 6).map((evt) => (
                    <tr key={evt.event_id} className="hover:bg-slate-800/30">
                      <td className="py-2 text-blue-400 truncate max-w-[100px]">{evt.event_id}</td>
                      <td className="py-2 text-slate-300">{evt.source_ip}</td>
                      <td className="py-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          evt.threat === 'Normal' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {evt.threat}
                        </span>
                      </td>
                      <td className="py-2 text-right">
                        <span className={`font-bold ${
                          evt.risk_category === 'CRITICAL' ? 'text-red-400' :
                          evt.risk_category === 'HIGH' ? 'text-orange-400' :
                          evt.risk_category === 'MODERATE' ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {evt.risk_score.toFixed(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
