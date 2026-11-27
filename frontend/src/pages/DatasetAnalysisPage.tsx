import React, { useEffect, useState } from 'react';
import { Database, Upload, FileText, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';

export const DatasetAnalysisPage: React.FC = () => {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<string>('reference_traffic.csv');
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const fetchDatasets = async () => {
    try {
      const res = await api.get('/datasets');
      setDatasets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSummary = async (filename: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/datasets/${filename}/summary`);
      setSummary(res.data);
      setSelectedDataset(filename);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
    loadSummary('reference_traffic.csv');
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setUploading(true);
    setUploadMessage(null);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await api.post('/datasets/upload', formData);
      setUploadMessage(`Dataset uploaded successfully: ${res.data.filename}`);
      fetchDatasets();
      loadSummary(res.data.filename);
      setUploadFile(null);
    } catch (err: any) {
      setUploadMessage(err.response?.data?.detail || 'Failed to upload dataset.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
          <Database className="w-5 h-5 text-blue-600" />
          <span>Reference Dataset Analysis & Schema Specification</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Benchmark flow dataset validation conforming strictly to CIC-IDS2017 & NSL-KDD standards
        </p>
      </div>

      {/* Dataset Selection & Upload */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">
            Available Datasets
          </h2>
          <div className="space-y-2">
            {datasets.map((d) => (
              <button
                key={d.id}
                onClick={() => loadSummary(d.filename)}
                className={`w-full p-3 rounded-lg text-left text-xs font-mono transition-all flex items-center justify-between ${
                  selectedDataset === d.filename
                    ? 'bg-blue-50 text-blue-700 border border-blue-300 font-semibold shadow-sm'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="truncate">
                  <div className="font-semibold">{d.filename}</div>
                  <div className="text-[10px] text-slate-400">{(d.size_bytes / 1024).toFixed(1)} KB</div>
                </div>
                {d.is_default && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-bold">
                    DEFAULT
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Upload New CSV Interface */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono mb-2">
              Upload New CSV
            </h3>
            <form onSubmit={handleUpload} className="space-y-3">
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-mono file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200"
              />
              <button
                type="submit"
                disabled={!uploadFile || uploading}
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-mono text-xs flex items-center justify-center space-x-1.5 disabled:opacity-50 transition-colors shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Validating...' : 'Upload & Validate'}</span>
              </button>
            </form>
            {uploadMessage && (
              <p className="text-[11px] font-mono text-blue-700 mt-2">{uploadMessage}</p>
            )}
          </div>
        </div>

        {/* Dataset Summary & Metrics */}
        <div className="md:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 font-mono">{selectedDataset}</h2>
              <p className="text-xs text-slate-500 font-mono">
                {summary?.source_documentation || 'Standard Network Flow Dataset'}
              </p>
            </div>
            {loading && <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />}
          </div>

          {summary ? (
            <div className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px]">TOTAL RECORDS</div>
                  <div className="text-lg font-bold text-slate-900">{summary.total_records}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px]">MISSING VALUES</div>
                  <div className="text-lg font-bold text-emerald-600">{summary.missing_values}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px]">FEATURE COLUMNS</div>
                  <div className="text-lg font-bold text-blue-600">{summary.columns?.length}</div>
                </div>
              </div>

              {/* Class Distribution */}
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-2">Class Distribution</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(summary.class_distribution || {}).map(([cls, count]: any) => (
                    <div key={cls} className="p-2.5 rounded bg-slate-50 border border-slate-200 flex justify-between items-center">
                      <span className="text-slate-800 font-medium">{cls}</span>
                      <span className="font-bold text-slate-900 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px]">
                        {count} ({((count / summary.total_records) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column Inspection */}
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-2">Schema Features & Types</h3>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 max-h-48 overflow-y-auto space-y-1 text-[11px]">
                  {Object.entries(summary.feature_types || {}).map(([col, dtype]: any) => (
                    <div key={col} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="text-slate-600">{col}</span>
                      <span className="text-blue-700 font-semibold">{dtype}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-slate-400 font-mono text-xs">No dataset selected.</div>
          )}
        </div>
      </div>
    </div>
  );
};
