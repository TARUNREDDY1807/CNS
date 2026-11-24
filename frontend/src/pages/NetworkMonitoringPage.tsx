import React, { useEffect, useState } from 'react';
import { Activity, Filter, ArrowDownUp, RefreshCw, Eye } from 'lucide-react';
import api from '../services/api';
import { NetworkEvent } from '../types';

export const NetworkMonitoringPage: React.FC = () => {
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [selectedEvent, setSelectedEvent] = useState<NetworkEvent | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 100 };
      if (sourceFilter !== 'ALL') {
        params.source_type = sourceFilter;
      }
      const res = await api.get('/threats', { params });
      setEvents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [sourceFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Activity className="w-5 h-5 text-blue-400" />
            <span>Network Traffic Monitoring</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time inspection of 5-tuple network flows with ML threat classification
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="bg-transparent text-slate-200 outline-none cursor-pointer"
            >
              <option value="ALL">All Sources</option>
              <option value="REFERENCE_DATASET">Reference Benchmark</option>
              <option value="LIVE_CAPTURE">Live Scapy Capture</option>
            </select>
          </div>

          <button
            onClick={fetchEvents}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <span className="text-xs font-mono text-slate-400">
            SHOWING {events.length} NETWORK FLOW RECORDS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase text-[10px]">
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Source IP : Port</th>
                <th className="py-3 px-4">Destination IP : Port</th>
                <th className="py-3 px-4">Protocol</th>
                <th className="py-3 px-4">Packets / Bytes</th>
                <th className="py-3 px-4">Threat (RF)</th>
                <th className="py-3 px-4">Anomaly (IF)</th>
                <th className="py-3 px-4 text-right">Risk Score</th>
                <th className="py-3 px-4 text-center">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {events.map((evt) => {
                const isThreat = evt.threat_detection?.is_threat;
                const isAnomaly = evt.anomaly_detection?.is_anomaly;
                const riskScore = evt.risk_assessment?.risk_score ?? 0;
                const riskCat = evt.risk_assessment?.risk_category ?? 'LOW';

                return (
                  <tr key={evt.event_id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-blue-400 font-semibold">{evt.event_id}</td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {evt.source_ip}:{evt.source_port}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {evt.destination_ip}:{evt.destination_port}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold text-[10px]">
                        {evt.protocol}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {evt.packet_count} pkts / {evt.bytes_transferred} B
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          isThreat ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                      >
                        {evt.threat_detection?.prediction || 'Normal'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          isAnomaly ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isAnomaly ? 'Anomaly' : 'Nominal'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-bold ${
                          riskCat === 'CRITICAL' ? 'text-red-400' :
                          riskCat === 'HIGH' ? 'text-orange-400' :
                          riskCat === 'MODERATE' ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {riskScore.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedEvent(evt)}
                        className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal / Inspector Drawer */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-lg w-full space-y-4 font-mono text-xs">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm">Flow Telemetry Detail</h3>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-slate-300">
              <div><span className="text-slate-500">Event ID:</span> {selectedEvent.event_id}</div>
              <div><span className="text-slate-500">Source Type:</span> {selectedEvent.source_type}</div>
              <div><span className="text-slate-500">Source:</span> {selectedEvent.source_ip}:{selectedEvent.source_port}</div>
              <div><span className="text-slate-500">Destination:</span> {selectedEvent.destination_ip}:{selectedEvent.destination_port}</div>
              <div><span className="text-slate-500">Protocol:</span> {selectedEvent.protocol}</div>
              <div><span className="text-slate-500">TCP Flags:</span> {selectedEvent.tcp_flags || 'None'}</div>
              <div><span className="text-slate-500">Duration:</span> {selectedEvent.flow_duration} ms</div>
              <div><span className="text-slate-500">Packets:</span> {selectedEvent.packet_count}</div>
              <div><span className="text-slate-500">Bytes:</span> {selectedEvent.bytes_transferred}</div>
              <div><span className="text-slate-500">Mean Len:</span> {selectedEvent.packet_length} B</div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1.5">
              <div className="text-cyan-400 font-bold">Random Forest Threat: {selectedEvent.threat_detection?.prediction}</div>
              <div className="text-slate-400">Confidence: {(selectedEvent.threat_detection?.confidence ?? 0 * 100).toFixed(1)}%</div>
              <div className="text-purple-400 font-bold">Isolation Forest Anomaly: {selectedEvent.anomaly_detection?.is_anomaly ? 'YES' : 'NO'}</div>
              <div className="text-slate-400">Normalized Anomaly Score: {selectedEvent.anomaly_detection?.normalized_anomaly_score.toFixed(3)}</div>
              <div className="text-red-400 font-bold">Risk Assessment: {selectedEvent.risk_assessment?.risk_score.toFixed(1)} ({selectedEvent.risk_assessment?.risk_category})</div>
            </div>

            <button
              onClick={() => setSelectedEvent(null)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
