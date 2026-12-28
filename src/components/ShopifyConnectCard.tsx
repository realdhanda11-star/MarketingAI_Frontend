
import { useState, useEffect, type FormEvent } from 'react';
import { ShoppingBag, Check, Loader2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';

type Status = 'loading' | 'disconnected' | 'connected';

export function ShopifyConnectCard() {
  const [status, setStatus] = useState<Status>('loading');
  const [accountName, setAccountName] = useState('');
  const [shopDomain, setShopDomain] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState('');

  const checkStatus = async () => {
    try {
      const data = await api.integrations.shopifyStatus();

      setStatus(data.connected ? 'connected' : 'disconnected');
      setAccountName(data.accountName || data.shopDomain || '');
      setShopDomain(data.shopDomain || '');
    } catch {
      setStatus('disconnected');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get('shopify');

    if (result === 'connected' || result === 'error') {
      if (result === 'error') {
        setError('Shopify authorization failed. Please try again.');
      }

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }

    checkStatus();
  }, []);

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();

    setSubmitting(true);
    setError('');

    try {
      const data = await api.integrations.shopifyConnect({
        shopDomain: shopDomain.trim(),
      });

      if (!data.authorizationUrl) {
        throw new Error('Shopify authorization URL was not returned.');
      }

      window.location.href = data.authorizationUrl;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not connect Shopify.'
      );
      setSubmitting(false);
    }
  };

  const handleDisconnect = async () => {
    setError('');
    setDisconnecting(true);

    try {
      await api.integrations.shopifyDisconnect();

      setStatus('disconnected');
      setAccountName('');
      setShopDomain('');
    } catch {
      setError('Could not disconnect Shopify. Please try again.');
    } finally {
      setDisconnecting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-center gap-3">
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        <p className="text-sm text-slate-500">
          Checking Shopify connection...
        </p>
      </div>
    );
  }

  if (status === 'connected') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
              <ShoppingBag className="h-5 w-5 text-emerald-600" />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                Shopify Connected
              </p>
              <p className="text-xs text-emerald-700">
                {accountName || shopDomain}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-4 w-4" /> Active
            </span>

            <button
              type="button"
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              {disconnecting ? 'Disconnecting...' : 'Disconnect'}
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 text-xs text-red-700">{error}</p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleConnect}
      className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">
            Connect Shopify
          </p>
          <p className="text-xs text-slate-500">
            Enter your Shopify store address to connect.
          </p>
        </div>
      </div>

      <label className="space-y-1 block">
        <span className="text-xs font-medium text-slate-600">
          Store address
        </span>

        <input
          required
          value={shopDomain}
          onChange={(e) => setShopDomain(e.target.value)}
          placeholder="your-store.myshopify.com"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
      </label>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-xs text-red-700">{error}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Secure connection using your Shopify app credentials.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 disabled:opacity-60"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}

          {submitting ? 'Redirecting...' : 'Connect Shopify'}
        </button>
      </div>
    </form>
  );
}
