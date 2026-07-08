import React, { useState, useEffect } from 'react';
import { Cpu, Check, AlertCircle, RefreshCw, Key, Link2, Settings2, Sliders, ToggleLeft } from 'lucide-react';
import { AIProvider } from '../types';

interface AIProvidersPanelProps {
  theme: string;
  tStyle: any;
  showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export default function AIProvidersPanel({ theme, tStyle, showToast }: AIProvidersPanelProps) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState<string>('');
  const [selectedProviderId, setSelectedProviderId] = useState<string>('gemini');
  const [loading, setLoading] = useState(false);
  
  // Form fields for currently selected provider
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [topP, setTopP] = useState(0.9);
  const [streaming, setStreaming] = useState(true);
  const [timeout, setTimeoutMs] = useState(30000);

  // Connection testing states
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/providers');
      const data = await res.json();
      setProviders(data.providers);
      setActiveProviderId(data.activeProviderId);
      
      // Load current form values for selected provider
      const selected = data.providers.find((p: any) => p.id === selectedProviderId);
      if (selected) {
        populateForm(selected);
      }
    } catch (e) {
      console.error('Error fetching providers:', e);
    } finally {
      setLoading(false);
    }
  };

  const populateForm = (p: AIProvider) => {
    setApiKey(p.apiKey || '');
    setBaseUrl(p.baseUrl || '');
    setModel(p.model || '');
    setTemperature(p.temperature ?? 0.7);
    setMaxTokens(p.maxTokens ?? 4096);
    setTopP(p.topP ?? 0.9);
    setStreaming(p.streaming ?? true);
    setTimeoutMs(p.timeout ?? 30000);
  };

  useEffect(() => {
    const p = providers.find(prov => prov.id === selectedProviderId);
    if (p) {
      populateForm(p);
    }
    setTestResult(null);
  }, [selectedProviderId, providers]);

  const handleSelectActiveProvider = async (id: string) => {
    try {
      const res = await fetch('/api/active-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        setActiveProviderId(id);
      }
    } catch (e) {
      console.error('Error setting active provider:', e);
    }
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/providers/${selectedProviderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey,
          baseUrl,
          model,
          temperature,
          maxTokens,
          topP,
          streaming,
          timeout
        })
      });
      if (res.ok) {
        const updated = await res.json();
        // Update local providers state
        setProviders(prev => prev.map(p => p.id === selectedProviderId ? { ...p, ...updated } : p));
        const providerName = providers.find(p => p.id === selectedProviderId)?.name || 'Provider';
        if (showToast) {
          showToast(`${providerName} configurations saved successfully!`, 'success');
        } else {
          alert(`${providerName} configurations saved successfully!`);
        }
      }
    } catch (e) {
      console.error('Error saving provider settings:', e);
    }
  };

  const handleTestConnection = async (id: string) => {
    try {
      setTestingId(id);
      setTestResult(null);
      const res = await fetch(`/api/providers/${id}/test`, {
        method: 'POST'
      });
      const data = await res.json();
      setTestResult(data);
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'Connection timeout.' });
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-white/5 overflow-hidden">
      
      {/* Left List of Providers */}
      <div className="w-full md:w-1/3 p-4 space-y-3 flex flex-col overflow-y-auto shrink-0 custom-scroll">
        <div className="pb-2 border-b border-white/5">
          <h3 className="text-xs font-bold font-display text-gray-200 uppercase tracking-wider">
            AI Service Providers
          </h3>
          <p className="text-[10px] text-gray-500 font-sans leading-relaxed mt-0.5">
            Select and set active silicon synthesis models.
          </p>
        </div>

        <div className="space-y-2">
          {providers.map((p) => {
            const isActive = activeProviderId === p.id;
            const isSelected = selectedProviderId === p.id;
            const isLocal = p.id === 'ollama' || p.id === 'lmstudio';

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProviderId(p.id)}
                className={`p-3 rounded-xl border transition cursor-pointer relative group flex items-center justify-between ${
                  isSelected 
                    ? 'bg-[#121c38] border-blue-500/30 shadow-md' 
                    : 'bg-black/20 border-white/5 hover:border-white/10 hover:bg-black/30'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold font-display ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                      {p.name}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold shrink-0 uppercase tracking-wide ${
                      isLocal 
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                        : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    }`}>
                      {isLocal ? 'LOCAL' : 'CLOUD'}
                    </span>
                  </div>
                  <p className="text-[9px] text-gray-500 font-mono truncate max-w-[160px]">
                    Model: {p.model}
                  </p>
                </div>

                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => handleSelectActiveProvider(p.id)}
                    className={`px-2 py-1 rounded text-[9px] font-bold font-display transition shrink-0 ${
                      isActive 
                        ? 'bg-emerald-500 text-black border border-emerald-400 shadow-emerald-500/10' 
                        : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    {isActive ? 'ACTIVE' : 'ACTIVATE'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Provider Form Configuration */}
      <div className="flex-1 p-5 overflow-y-auto custom-scroll space-y-4">
        {providers.map(p => {
          if (p.id !== selectedProviderId) return null;

          return (
            <div key={p.id} className="space-y-4">
              <div className="border-b border-white/5 pb-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold font-display text-gray-100 flex items-center gap-2">
                    <Cpu size={16} className={tStyle.textAccent} />
                    <span>Configure {p.name}</span>
                  </h3>
                  
                  <button
                    type="button"
                    onClick={() => handleTestConnection(p.id)}
                    disabled={testingId === p.id}
                    className="flex items-center gap-1.5 px-3 py-1 bg-black/40 border border-white/10 hover:bg-white/5 transition rounded-lg text-[10px] font-bold font-display text-gray-300 disabled:opacity-50"
                  >
                    {testingId === p.id ? (
                      <RefreshCw size={11} className="animate-spin" />
                    ) : (
                      <ToggleLeft size={11} className={tStyle.textAccent} />
                    )}
                    <span>Test Connection</span>
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 font-sans mt-1">
                  Adjust microarchitectural synthesizer model hyperparameters and secure API keys.
                </p>
              </div>

              {testResult && (
                <div className={`p-3 rounded-xl border text-[10px] flex gap-2.5 items-start ${
                  testResult.success 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
                    : 'bg-red-500/10 border-red-500/20 text-red-300'
                }`}>
                  {testResult.success ? (
                    <Check size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-bold">
                      Connection Test {testResult.success ? 'Successful' : 'Failed'}
                    </p>
                    <p className="font-mono text-[9px] leading-relaxed break-all">
                      {testResult.message}
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveProvider} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* API Key */}
                  <div className="space-y-1.5 col-span-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 font-display uppercase tracking-wider flex items-center gap-1">
                      <Key size={10} />
                      <span>API Security Key</span>
                    </label>
                    <input
                      type="password"
                      placeholder={p.apiKey ? '••••••••' : 'Enter API Credential Key'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 text-gray-200 text-[11px] font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Base URL (only for non-native cloud integrations) */}
                  {(p.id === 'openrouter' || p.id === 'ollama' || p.id === 'lmstudio') && (
                    <div className="space-y-1.5 col-span-1 md:col-span-2 animate-fade-in">
                      <label className="text-[10px] font-bold text-gray-400 font-display uppercase tracking-wider flex items-center gap-1">
                        <Link2 size={10} />
                        <span>Base API Endpoint URL</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. http://localhost:11434/v1"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        className="w-full bg-black/40 border border-white/5 text-gray-200 text-[11px] font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  )}

                  {/* Model */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 font-display uppercase tracking-wider flex items-center gap-1">
                      <Settings2 size={10} />
                      <span>Synthesizer Model</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. gpt-4o, claude-3-5-sonnet"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="w-full bg-black/40 border border-white/5 text-gray-200 text-[11px] font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Timeout */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 font-display uppercase tracking-wider">
                      API Timeout (ms)
                    </label>
                    <input
                      type="number"
                      required
                      value={timeout}
                      onChange={(e) => setTimeoutMs(parseInt(e.target.value))}
                      className="w-full bg-black/40 border border-white/5 text-gray-200 text-[11px] font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Temperature */}
                  <div className="space-y-1.5 bg-black/25 p-3 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 font-display uppercase">
                      <span className="flex items-center gap-1"><Sliders size={10} /> Temperature</span>
                      <span className="font-mono text-blue-400">{temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="w-full accent-blue-500 cursor-pointer h-1 rounded-lg bg-white/10 mt-2"
                    />
                  </div>

                  {/* Top P */}
                  <div className="space-y-1.5 bg-black/25 p-3 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 font-display uppercase">
                      <span>Top P Sampling</span>
                      <span className="font-mono text-blue-400">{topP}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={topP}
                      onChange={(e) => setTopP(parseFloat(e.target.value))}
                      className="w-full accent-blue-500 cursor-pointer h-1 rounded-lg bg-white/10 mt-2"
                    />
                  </div>

                  {/* Max Tokens */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 font-display uppercase tracking-wider">
                      Max Completion Tokens
                    </label>
                    <input
                      type="number"
                      required
                      value={maxTokens}
                      onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                      className="w-full bg-black/40 border border-white/5 text-gray-200 text-[11px] font-mono px-3 py-2 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Streaming Toggle */}
                  <div className="flex items-center justify-between bg-black/25 p-3.5 rounded-xl border border-white/5 mt-5">
                    <div className="space-y-0.5 text-left">
                      <p className="text-[10px] font-bold text-gray-300 font-display uppercase">
                        Stream Completions
                      </p>
                      <p className="text-[8px] text-gray-500 font-sans leading-tight">
                        Enable real-time incremental tokens transmission.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={streaming}
                      onChange={(e) => setStreaming(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-white/10 rounded accent-blue-500 bg-black/40 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                  </div>

                </div>

                <div className="flex justify-end pt-4 border-t border-white/5">
                  <button
                    type="submit"
                    className={`px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-lg shadow-lg transition duration-150 text-xs`}
                  >
                    Save Provider Configuration
                  </button>
                </div>
              </form>
            </div>
          );
        })}
      </div>

    </div>
  );
}
