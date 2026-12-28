import { useState, useEffect, useCallback } from 'react';
import { Plug, Check, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';

type Platform = 'google-ads' | 'meta-ads';

interface ConnectCardProps {
  platform: Platform;
  platformName: string;
  icon: React.ReactNode;
  accentColor: string;
  connectedText: string;
  providerLogo?: React.ReactNode;
  connectLabel?: string;
}

export function ConnectCard({
  platform,
  platformName,
  icon,
  accentColor,
  connectedText,
  providerLogo,
  connectLabel = 'Connect',
}: ConnectCardProps) {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [accountName, setAccountName] = useState('');

  const checkStatus = useCallback(async () => {
    try {
      const data = platform === 'google-ads'
        ? await api.integrations.googleAdsStatus()
        : await api.integrations.metaAdsStatus();
      if (data.connected) {
        setStatus('connected');
        setAccountName(data.accountName || connectedText);
      } else {
        setStatus('disconnected');
      }
    } catch {
      setStatus('disconnected');
    }
  }, [platform, connectedText]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleConnect = async () => {
    setStatus('connecting');
    try {
      const { authUrl } = platform === 'google-ads'
        ? await api.integrations.googleAdsConnect()
        : await api.integrations.metaAdsConnect();
      window.location.href = authUrl;
    } catch {
      setStatus('error');
    }
  };

  const handleDisconnect = async () => {
    try {
      if (platform === 'google-ads') {
        await api.integrations.googleAdsDisconnect();
      } else {
        await api.integrations.metaAdsDisconnect();
      }
      setStatus('disconnected');
    } catch {
      // keep current state
    }
  };

  if (status === 'connected') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', accentColor)}>
              {icon}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{platformName} Connected</p>
              <p className="text-xs text-emerald-700">{accountName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-4 w-4" /> Active
            </span>
            <button
              onClick={handleDisconnect}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Disconnect
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'connecting') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', accentColor)}>
            {icon}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">Connecting to {platformName}...</p>
            <p className="text-xs text-slate-500">Redirecting to authorization page</p>
          </div>
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', accentColor)}>
              {icon}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Connection Failed</p>
              <p className="text-xs text-red-600">Could not connect to {platformName}. Try again.</p>
            </div>
          </div>
          <button
            onClick={() => setStatus('disconnected')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', accentColor)}>
            {icon}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Connect {platformName}</p>
            <p className="text-xs text-slate-500">Link your account to see live data on this dashboard</p>
          </div>
        </div>
        <button
          onClick={handleConnect}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800"
        >
          {providerLogo || <Plug className="h-4 w-4" />}
          {connectLabel}
        </button>
      </div>
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-3">
        <AlertCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500">
          You'll be redirected to authorize access. We only read your marketing data — we never make changes without your permission.
        </p>
      </div>
    </div>
  );
}
