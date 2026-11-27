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
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Compass className="w-5 h-5 text-purple-600" />
            <span>Isolation Forest Intelligent Anomaly Detection</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unsupervised tree isolation isolating structural outliers and novel zero-day behaviors from normal baseline
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 text-xs font-mono text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={anomaliesOnly}
              onChange={(e) => setAnomaliesOnly(e.target.checked)}
              className="rounded bg-slate-100 border-slate-300 text-purple-600 focus:ring-0"
            />
            <span>Show Anomalies Only</span>
          </label>
          <button
            onClick={fetchAnomalies}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Model Distinctions Info Callout */}
      <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-xs font-mono text-purple-900 flex items-start space-x-3 shadow-sm">
        <Compass className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Architectural Distinction: Anomaly Score vs. Threat Risk Score</span>
          <p className="text-[11px] text-purple-800 mt-0.5">
            Isolation Forest outputs an unsupervised mathematical deviation score (Normalized: 0.0 = standard, 1.0 = extreme outlier). The composite Threat Risk Score (0–100) is calculated separately by the Risk Assessment Engine combining Random Forest, anomaly deviations, volume, and sensitive ports.
          </p>
        </div>
      </div>

      {/* Anomalies Table */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <span className="font-bold text-slate-900">Isolation Forest Event Detections</span>
          <span className="text-slate-500">{events.length} Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase text-[10px]">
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
            <tbody className="divide-y divide-slate-100">
              {events.map((evt) => {
                const isAnomaly = evt.anomaly_detection?.is_anomaly;
                const rawScore = evt.anomaly_detection?.anomaly_score ?? 0;
                const normScore = evt.anomaly_detection?.normalized_anomaly_score ?? 0;

                return (
                  <tr key={evt.event_id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-blue-600 font-semibold">{evt.event_id}</td>
                    <td className="py-2.5 px-4 text-slate-500">{new Date(evt.timestamp).toLocaleTimeString()}</td>
                    <td className="py-2.5 px-4 text-slate-700">{evt.source_ip}:{evt.source_port}</td>
                    <td className="py-2.5 px-4 text-slate-700">{evt.destination_ip}:{evt.destination_port}</td>
                    <td className="py-2.5 px-4 text-slate-500">{rawScore.toFixed(4)}</td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div
                            className={`h-full ${normScore > 0.6 ? 'bg-purple-600' : 'bg-slate-400'}`}
                            style={{ width: `${Math.min(100, normScore * 100)}%` }}
                          ></div>
                        </div>
                        <span className="font-bold text-slate-800">{(normScore * 100).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isAnomaly ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {isAnomaly ? 'ANOMALOUS' : 'NORMAL'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-800">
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
