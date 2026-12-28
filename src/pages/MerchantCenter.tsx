
import { useCallback, useEffect, useState } from 'react';
import {
  Package,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Link2,
  Unlink,
  ExternalLink,
} from 'lucide-react';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface MerchantProduct {
  name?: string;
  offerId?: string;
  productAttributes?: {
    title?: string;
    description?: string;
    link?: string;
    imageLink?: string;
    availability?: string;
    price?: {
      amountMicros?: string;
      currencyCode?: string;
    };
    salePrice?: {
      amountMicros?: string;
      currencyCode?: string;
    };
    condition?: string;
    brand?: string;
  };
  // Also supports already-normalized products.
  title?: string;
  link?: string;
  imageLink?: string;
  availability?: string;
  price?: {
    amountMicros?: string;
    currencyCode?: string;
  };
  condition?: string;
  [key: string]: any;
}

interface ConnectionStatus {
  connected: boolean;
  accountId?: string;
  connectedAt?: string;
}

async function merchantRequest(
  path: string,
  options: RequestInit = {}
) {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || 'Request failed');
  }

  return result;
}

function getProductAttributes(product: MerchantProduct) {
  return product.productAttributes || product;
}

function formatPrice(price?: MerchantProduct['price']) {
  if (!price || price.amountMicros == null) {
    return 'Not available';
  }

  // Merchant API amountMicros uses 1,000,000 micros per currency unit.
  const amount = Number(price.amountMicros) / 1_000_000;

  if (!Number.isFinite(amount)) return 'Not available';

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: price.currencyCode || 'INR',
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount} ${price.currencyCode || ''}`;
  }
}

function formatAvailability(value?: string) {
  if (!value) return 'Unknown';

  const values: Record<string, string> = {
    IN_STOCK: 'In stock',
    OUT_OF_STOCK: 'Out of stock',
    PREORDER: 'Preorder',
    BACKORDER: 'Backorder',
  };

  return values[value] || value.replace(/_/g, ' ');
}

function formatCondition(value?: string) {
  if (!value) return '—';

  const values: Record<string, string> = {
    NEW: 'New',
    USED: 'Used',
    REFURBISHED: 'Refurbished',
  };

  return values[value] || value;
}

export function MerchantCenter() {
  const [status, setStatus] = useState<ConnectionStatus>({
    connected: false,
  });
  const [products, setProducts] = useState<MerchantProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadMerchantData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const statusResult = await merchantRequest(
        '/integrations/merchant-center/status'
      );

      setStatus(statusResult);

      if (statusResult.connected) {
        const productResult = await merchantRequest(
          '/integrations/merchant-center/products'
        );

        setProducts(productResult.products || []);
      } else {
        setProducts([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load Merchant Center data'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get('connected') === '1') {
      setMessage('Google Merchant Center connected successfully.');
      window.history.replaceState({}, '', window.location.pathname);
    }

    const callbackError = params.get('error');

    if (callbackError) {
      setError(callbackError);
      window.history.replaceState({}, '', window.location.pathname);
    }

    loadMerchantData();
  }, [loadMerchantData]);

  const handleConnect = async () => {
    setConnecting(true);
    setError('');
    setMessage('');

    try {
      const result = await merchantRequest(
        '/integrations/merchant-center/connect'
      );

      if (!result.authUrl) {
        throw new Error('Google authorization URL was not returned');
      }

      window.location.assign(result.authUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect Google Merchant Center'
      );
      setConnecting(false);
    }
  };

  const handleRegister = async () => {
    setRegistering(true);
    setError('');
    setMessage('');

    try {
      const result = await merchantRequest(
        '/integrations/merchant-center/register',
        { method: 'POST' }
      );

      setMessage(
        result.message || 'Google Cloud project registration completed.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Project registration failed'
      );
    } finally {
      setRegistering(false);
    }
  };

  const handleRefresh = async () => {
    await loadMerchantData();
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect Merchant Center?')) {
      return;
    }

    setDisconnecting(true);
    setError('');
    setMessage('');

    try {
      await merchantRequest(
        '/integrations/merchant-center/disconnect',
        { method: 'POST' }
      );

      setStatus({ connected: false });
      setProducts([]);
      setMessage('Google Merchant Center disconnected.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not disconnect account'
      );
    } finally {
      setDisconnecting(false);
    }
  };

  const approvedProducts = products.filter((product) => {
    const attributes = getProductAttributes(product);
    return attributes.availability === 'IN_STOCK';
  }).length;

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
            <Package className="h-5 w-5 text-blue-600" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Google Merchant Center
            </h1>
            <p className="text-sm text-slate-500">
              Manage your Merchant Center products
            </p>
          </div>
        </div>

        {status.connected && (
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <p>{message}</p>
        </div>
      )}

      {/* Connection card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                status.connected ? 'bg-emerald-50' : 'bg-slate-100'
              }`}
            >
              {status.connected ? (
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              ) : (
                <Link2 className="h-5 w-5 text-slate-500" />
              )}
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">
                Google Merchant Center Connection
              </h2>
              <p className="text-sm text-slate-500">
                {loading
                  ? 'Checking connection...'
                  : status.connected
                    ? 'Your Google account is connected'
                    : 'Connect your Google account to get product data'}
              </p>
            </div>
          </div>

          {status.connected ? (
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Unlink className="h-4 w-4" />
              {disconnecting ? 'Disconnecting...' : 'Disconnect'}
            </button>
          ) : (
            <button
              onClick={handleConnect}
              disabled={connecting || loading}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Link2 className="h-4 w-4" />
              {connecting ? 'Connecting...' : 'Connect Google Merchant Center'}
            </button>
          )}
        </div>

        {status.connected && (
          <div className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600 space-y-1">
            <p>
              <span className="font-medium">Account ID:</span>{' '}
              {status.accountId || 'Not available'}
            </p>
            {status.connectedAt && (
              <p>
                <span className="font-medium">Connected:</span>{' '}
                {new Date(status.connectedAt).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <RefreshCw className="mx-auto h-7 w-7 animate-spin text-blue-600" />
          <p className="mt-3 text-sm text-slate-500">
            Loading Merchant Center data...
          </p>
        </div>
      )}

      {/* Not connected */}
      {!loading && !status.connected && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Connect your Merchant Center account
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            Connect your Google account to retrieve your actual Merchant Center
            products and view them inside MarketingAI.
          </p>
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {connecting ? 'Connecting...' : 'Connect with Google'}
          </button>
        </div>
      )}

      {/* Connected data */}
      {!loading && status.connected && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 mb-2">
                <Package className="h-5 w-5 text-blue-600" />
                <p className="text-sm text-slate-500">Total Products Retrieved</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {products.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <p className="text-sm text-slate-500">Products In Stock</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {approvedProducts}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Based on product availability
              </p>
            </div>
          </div>

          {/* Registration */}
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-blue-900">
                  Google Cloud Project Registration
                </h3>
                <p className="mt-1 text-sm text-blue-700">
                  Register your Google Cloud project with Merchant Center if
                  it has not already been registered.
                </p>
              </div>

              <button
                onClick={handleRegister}
                disabled={registering}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {registering ? 'Registering...' : 'Register Project'}
              </button>
            </div>
          </div>

          {/* Products */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Merchant Center Products
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Actual products returned by Google Merchant API
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                {products.length} products
              </span>
            </div>

            {products.length === 0 ? (
              <div className="p-10 text-center">
                <AlertCircle className="mx-auto h-9 w-9 text-amber-500" />
                <p className="mt-3 font-medium text-slate-800">
                  No products returned
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Check your Merchant Center account, product listings and API access.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Product</th>
                      <th className="px-5 py-3 font-medium">Offer ID</th>
                      <th className="px-5 py-3 font-medium">Price</th>
                      <th className="px-5 py-3 font-medium">Availability</th>
                      <th className="px-5 py-3 font-medium">Condition</th>
                      <th className="px-5 py-3 font-medium">Link</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {products.map((product, index) => {
                      const attributes = getProductAttributes(product);
                      const title = attributes.title || 'Untitled product';
                      const salePrice = attributes.salePrice;
                      const regularPrice = attributes.price;
                      const displayPrice = salePrice || regularPrice;

                      return (
                        <tr
                          key={product.name || product.offerId || index}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3 min-w-[260px]">
                              {attributes.imageLink ? (
                                <img
                                  src={attributes.imageLink}
                                  alt={title}
                                  loading="lazy"
                                  className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
                                  <Package className="h-5 w-5 text-slate-400" />
                                </div>
                              )}

                              <div className="min-w-0">
                                <p className="font-medium text-slate-900">
                                  {title}
                                </p>
                                {attributes.brand && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    {attributes.brand}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                            {product.offerId || '—'}
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-800 whitespace-nowrap">
                            <div>{formatPrice(displayPrice)}</div>
                            {salePrice && regularPrice && (
                              <div className="mt-1 text-xs text-slate-400 line-through">
                                {formatPrice(regularPrice)}
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                attributes.availability === 'IN_STOCK'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : attributes.availability === 'OUT_OF_STOCK'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {formatAvailability(attributes.availability)}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {formatCondition(attributes.condition)}
                          </td>

                          <td className="px-5 py-4">
                            {attributes.link ? (
                              <a
                                href={attributes.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 hover:underline whitespace-nowrap"
                              >
                                View <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
