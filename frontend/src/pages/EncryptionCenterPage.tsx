import React, { useEffect, useState } from 'react';
import { Lock, Unlock, Upload, Download, ShieldCheck, AlertCircle, FileText, Key, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { EncryptedFile } from '../types';

export const EncryptionCenterPage: React.FC = () => {
  const [files, setFiles] = useState<EncryptedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [encrypting, setEncrypting] = useState(false);
  const [decryptingId, setDecryptingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<any | null>(null);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const res = await api.get('/encryption/files');
      setFiles(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleEncrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setEncrypting(true);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await api.post('/encryption/encrypt', formData);
      setMessage(`Successfully encrypted ${res.data.original_filename} with AES-256-GCM (File ID: ${res.data.file_id})`);
      setUploadFile(null);
      fetchFiles();
    } catch (err: any) {
      setMessage(`Encryption failed: ${err.response?.data?.detail || 'Error'}`);
    } finally {
      setEncrypting(false);
    }
  };

  const handleDecrypt = async (fileId: string, filename: string) => {
    setDecryptingId(fileId);
    setMessage(null);
    try {
      const response = await api.post(`/encryption/decrypt/${fileId}`, {}, { responseType: 'blob' });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage(`Authenticated & recovered plaintext for ${filename}`);
      fetchFiles();
    } catch (err: any) {
      setMessage(`Decryption or integrity verification failed: ${err.response?.data?.detail || 'Integrity Error'}`);
      fetchFiles();
    } finally {
      setDecryptingId(null);
    }
  };

  const inspectMetadata = async (fileId: string) => {
    try {
      const res = await api.get(`/encryption/files/${fileId}`);
      setSelectedFileMeta(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
          <Lock className="w-5 h-5 text-emerald-600" />
          <span>Adaptive AES-256-GCM Envelope Encryption Center</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Authenticated file encryption with unique 96-bit nonces, 128-bit authentication tags, and Master KEK envelope protection
        </p>
      </div>

      {/* Security Principles Banner */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm font-mono text-xs grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-700">
        <div className="flex items-center space-x-2">
          <Key className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <span>256-bit DEK per file wrapped with KEK</span>
        </div>
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>128-bit GMAC Authentication Tag</span>
        </div>
        <div className="flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-purple-600 flex-shrink-0" />
          <span>Adaptive Threat Policy Enforcement</span>
        </div>
      </div>

      {/* File Upload Form */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono mb-3">
          Upload & Seal Sensitive File
        </h2>
        <form onSubmit={handleEncrypt} className="flex flex-col sm:flex-row items-center gap-3 font-mono text-xs">
          <input
            type="file"
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="flex-1 w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-mono file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
          />
          <button
            type="submit"
            disabled={!uploadFile || encrypting}
            className="w-full sm:w-auto py-2.5 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center space-x-2 disabled:opacity-50 transition-colors shadow-sm"
          >
            <Lock className="w-4 h-4" />
            <span>{encrypting ? 'Encrypting with AES-256-GCM...' : 'Encrypt & Store'}</span>
          </button>
        </form>

        {message && (
          <p className="mt-3 p-2.5 rounded bg-blue-50 border border-blue-200 text-[11px] font-mono text-blue-800">
            {message}
          </p>
        )}
      </div>

      {/* Encrypted Vault Table */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <span className="font-bold text-slate-900">Protected File Vault ({files.length} Sealed Objects)</span>
          <button onClick={fetchFiles} className="text-slate-400 hover:text-slate-700">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase text-[10px]">
                <th className="py-3 px-4">File ID</th>
                <th className="py-3 px-4">Original Filename</th>
                <th className="py-3 px-4">Payload Size</th>
                <th className="py-3 px-4">Algorithm</th>
                <th className="py-3 px-4">Ciphertext Hash (SHA-256)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {files.map((f) => (
                <tr key={f.file_id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 text-blue-600 font-semibold">{f.file_id}</td>
                  <td className="py-2.5 px-4 text-slate-800 font-medium">{f.original_filename}</td>
                  <td className="py-2.5 px-4 text-slate-500">{(f.file_size_bytes / 1024).toFixed(1)} KB</td>
                  <td className="py-2.5 px-4 text-slate-700 font-bold">{f.algorithm || 'AES-256-GCM'}</td>
                  <td className="py-2.5 px-4 text-slate-400 truncate max-w-xs">{f.ciphertext_hash_sha256 || 'N/A'}</td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      f.status === 'ENCRYPTED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      f.status === 'DECRYPTED' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {f.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center space-x-2">
                    <button
                      onClick={() => inspectMetadata(f.file_id)}
                      className="p-1 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] border border-slate-200 font-medium"
                    >
                      Inspect
                    </button>
                    <button
                      onClick={() => handleDecrypt(f.file_id, f.original_filename)}
                      disabled={decryptingId === f.file_id}
                      className="p-1 px-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold transition-colors disabled:opacity-50 shadow-sm"
                    >
                      {decryptingId === f.file_id ? 'Verifying...' : 'Decrypt'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metadata Drawer Modal */}
      {selectedFileMeta && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full space-y-4 font-mono text-xs shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Envelope Encryption Metadata</h3>
              <button onClick={() => setSelectedFileMeta(null)} className="text-slate-400 hover:text-slate-700 text-base">✕</button>
            </div>
            <div className="space-y-2 text-slate-700">
              <div><span className="text-slate-400">File ID:</span> {selectedFileMeta.file_id}</div>
              <div><span className="text-slate-400">Algorithm:</span> {selectedFileMeta.metadata?.algorithm}</div>
              <div><span className="text-slate-400">KEK Identifier:</span> {selectedFileMeta.metadata?.kek_identifier}</div>
              <div><span className="text-slate-400">96-bit Nonce (B64):</span> <span className="text-blue-700 font-semibold">{selectedFileMeta.metadata?.nonce_b64}</span></div>
              <div><span className="text-slate-400">128-bit Tag (B64):</span> <span className="text-purple-700 font-semibold">{selectedFileMeta.metadata?.tag_b64}</span></div>
              <div><span className="text-slate-400">Plaintext SHA-256:</span> <span className="text-slate-600 break-all">{selectedFileMeta.metadata?.plaintext_hash_sha256}</span></div>
              <div><span className="text-slate-400">Ciphertext SHA-256:</span> <span className="text-slate-600 break-all">{selectedFileMeta.metadata?.ciphertext_hash_sha256}</span></div>
            </div>
            <button
              onClick={() => setSelectedFileMeta(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors border border-slate-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
