import React, { useEffect, useState } from 'react';
import { Compass, AlertTriangle, RefreshCw, BarChart2 } from 'lucide-react';
import api from '../services/api';
import { NetworkEvent } from '../types';

export const AnomalyDetectionPage: React.FC = () => {
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [anomaliesOnly, setAnomaliesOnly] = useState(true);

  const fetchAnomalies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/anomalies', {
        params: { anomalies_only: anomaliesOnly, limit: 100 }
      });
      setEvents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalies();
  }, [anomaliesOnly]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Compass className="w-5 h-5 text-purple-400" />
            <span>Isolation Forest Intelligent Anomaly Detection</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Unsupervised tree isolation isolating structural outliers and novel zero-day behaviors from normal baseline
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 text-xs font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={anomaliesOnly}
              onChange={(e) => setAnomaliesOnly(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-purple-500 focus:ring-0"
            />
            <span>Show Anomalies Only</span>
          </label>
          <button
            onClick={fetchAnomalies}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Model Distinctions Info Callout */}
      <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs font-mono text-purple-300 flex items-start space-x-3">
        <Compass className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Architectural Distinction: Anomaly Score vs. Threat Risk Score</span>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Isolation Forest outputs an unsupervised mathematical deviation score (Normalized: 0.0 = standard, 1.0 = extreme outlier). The composite Threat Risk Score (0–100) is calculated separately by the Risk Assessment Engine combining Random Forest, anomaly deviations, volume, and sensitive ports.
          </p>
        </div>
      </div>

      {/* Anomalies Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <span className="font-bold text-white">Isolation Forest Event Detections</span>
          <span className="text-slate-400">{events.length} Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Raw Decision Score</th>
                <th className="py-3 px-4">Normalized Anomaly Score</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4 text-right">Composite Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {events.map((evt) => {
                const isAnomaly = evt.anomaly_detection?.is_anomaly;
                const rawScore = evt.anomaly_detection?.anomaly_score ?? 0;
                const normScore = evt.anomaly_detection?.normalized_anomaly_score ?? 0;

                return (
                  <tr key={evt.event_id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 text-blue-400 font-semibold">{evt.event_id}</td>
                    <td className="py-2.5 px-4 text-slate-400">{new Date(evt.timestamp).toLocaleTimeString()}</td>
                    <td className="py-2.5 px-4 text-slate-300">{evt.source_ip}:{evt.source_port}</td>
                    <td className="py-2.5 px-4 text-slate-300">{evt.destination_ip}:{evt.destination_port}</td>
                    <td className="py-2.5 px-4 text-slate-400">{rawScore.toFixed(4)}</td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${normScore > 0.6 ? 'bg-purple-500' : 'bg-slate-500'}`}
                            style={{ width: `${Math.min(100, normScore * 100)}%` }}
                          ></div>
                        </div>
                        <span className="font-bold text-slate-200">{(normScore * 100).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isAnomaly ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30' : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {isAnomaly ? 'ANOMALOUS' : 'NORMAL'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-200">
                      {evt.risk_assessment?.risk_score.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
