import React, { useEffect, useState } from 'react';
import { Radio, Play, Square, RefreshCw, AlertCircle, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { CapturedPacket } from '../types';

export const LiveCapturePage: React.FC = () => {
  const [interfaces, setInterfaces] = useState<any[]>([]);
  const [selectedIface, setSelectedIface] = useState<string>('');
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [capturedPackets, setCapturedPackets] = useState<CapturedPacket[]>([]);
  const [packetCount, setPacketCount] = useState<number>(0);
  const [maxPackets, setMaxPackets] = useState<number>(100);
  const [timeoutSec, setTimeoutSec] = useState<number>(30);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState<number>(0);

  const fetchInterfaces = async () => {
    try {
      const res = await api.get('/network/interfaces');
      setInterfaces(res.data);
      if (res.data.length > 0 && !selectedIface) {
        setSelectedIface(res.data[0].name);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const checkStatus = async () => {
    try {
      const res = await api.get('/network/capture/status');
      setIsCapturing(res.data.is_capturing);
      setPacketCount(res.data.packets_captured);
      setElapsed(res.data.elapsed_seconds);
      if (res.data.session_id) {
        setSessionId(res.data.session_id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCapturedPackets = async () => {
    try {
      const res = await api.get('/network/captured-events', { params: { limit: 100 } });
      setCapturedPackets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchInterfaces();
    checkStatus();
    fetchCapturedPackets();
  }, []);

  useEffect(() => {
    let interval: any;
    if (isCapturing) {
      interval = setInterval(() => {
        checkStatus();
        fetchCapturedPackets();
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isCapturing]);

  const handleStart = async () => {
    try {
      const res = await api.post('/network/capture/start', {
        interface_name: selectedIface,
        max_packets: maxPackets,
        timeout_seconds: timeoutSec
      });
      setIsCapturing(true);
      setSessionId(res.data.session_id);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to start capture');
    }
  };

  const handleStop = async () => {
    try {
      await api.post('/network/capture/stop');
      setIsCapturing(false);
      checkStatus();
      fetchCapturedPackets();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Radio className="w-5 h-5 text-red-500 animate-pulse" />
            <span>Live Packet Capture (Scapy Engine)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Collect real-time network frames, extract packet headers, aggregate 5-tuples, and evaluate ML threats
          </p>
        </div>

        <div className="flex items-center space-x-2 font-mono text-xs">
          <span className={`px-2.5 py-1 rounded-full flex items-center space-x-1.5 ${
            isCapturing ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-slate-800 text-slate-400'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isCapturing ? 'bg-red-500 animate-ping' : 'bg-slate-600'}`}></span>
            <span>{isCapturing ? 'CAPTURING LIVE' : 'IDLE'}</span>
          </span>
        </div>
      </div>

      {/* Control Panel */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 font-mono text-xs">
        <div>
          <label className="block text-slate-400 text-[10px] uppercase mb-1">Network Interface</label>
          <select
            value={selectedIface}
            onChange={(e) => setSelectedIface(e.target.value)}
            disabled={isCapturing}
            className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none"
          >
            {interfaces.map((i) => (
              <option key={i.id} value={i.name}>
                {i.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 text-[10px] uppercase mb-1">Max Packets</label>
          <input
            type="number"
            value={maxPackets}
            onChange={(e) => setMaxPackets(Number(e.target.value))}
            disabled={isCapturing}
            className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none"
          />
        </div>

        <div>
          <label className="block text-slate-400 text-[10px] uppercase mb-1">Timeout (Sec)</label>
          <input
            type="number"
            value={timeoutSec}
            onChange={(e) => setTimeoutSec(Number(e.target.value))}
            disabled={isCapturing}
            className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none"
          />
        </div>

        <div className="flex items-end space-x-2">
          {!isCapturing ? (
            <button
              onClick={handleStart}
              className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Start Capture</span>
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="flex-1 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Square className="w-4 h-4" />
              <span>Stop & Analyze</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-time Packet Counter Metrics */}
      <div className="grid grid-cols-3 gap-4 font-mono text-xs">
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-slate-500 text-[10px]">CAPTURED PACKETS</div>
          <div className="text-2xl font-bold text-cyan-400">{packetCount}</div>
        </div>
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-slate-500 text-[10px]">ELAPSED TIME</div>
          <div className="text-2xl font-bold text-white">{elapsed.toFixed(1)}s</div>
        </div>
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-slate-500 text-[10px]">ACTIVE SESSION</div>
          <div className="text-sm font-bold text-blue-400 truncate mt-1.5">{sessionId || 'N/A'}</div>
        </div>
      </div>

      {/* Captured Frames Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <span className="font-bold text-white">Captured Packet Frames Stream</span>
          <button onClick={fetchCapturedPackets} className="text-slate-400 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-500 text-[10px] uppercase">
                <th className="py-2.5 px-4">#</th>
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-4">Source</th>
                <th className="py-2.5 px-4">Destination</th>
                <th className="py-2.5 px-4">Protocol</th>
                <th className="py-2.5 px-4">Length</th>
                <th className="py-2.5 px-4">Info</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {capturedPackets.map((pkt) => (
                <tr key={pkt.id} className="hover:bg-slate-800/30">
                  <td className="py-2 px-4 text-slate-500">{pkt.packet_index}</td>
                  <td className="py-2 px-4 text-slate-400">{new Date(pkt.timestamp).toLocaleTimeString()}</td>
                  <td className="py-2 px-4 text-cyan-400">{pkt.source_ip}:{pkt.source_port}</td>
                  <td className="py-2 px-4 text-slate-300">{pkt.destination_ip}:{pkt.destination_port}</td>
                  <td className="py-2 px-4">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                      {pkt.protocol}
                    </span>
                  </td>
                  <td className="py-2 px-4 text-slate-400">{pkt.length} B</td>
                  <td className="py-2 px-4 text-slate-400 truncate max-w-xs">{pkt.info}</td>
                </tr>
              ))}
              {capturedPackets.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No packets captured yet. Select an interface and click 'Start Capture'.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
