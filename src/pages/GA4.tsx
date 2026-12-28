import { useCallback, useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  BarChart3,
  Users,
  Eye,
  ShoppingCart,
  TrendingUp,
  RefreshCw,
  Link2,
  Unlink,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '@/lib/utils';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface DailyData {
  date: string;
  users: number;
  sessions: number;
  conversions: number;
  revenue: number;
}

interface GA4Summary {
  propertyName: string;
  propertyId: string;
  dateRange: string;
  totals: {
    users: number;
    sessions: number;
    conversions: number;
    revenue: number;
  };
  daily: DailyData[];
}

interface GA4Status {
  connected: boolean;
  accountName: string | null;
  connectedAt: string | null;
  propertyId: string | null;
}

const dateRanges = [
  { label: '7 Days', days: 7 },
  { label: '15 Days', days: 15 },
  { label: '30 Days', days: 30 },
  { label: '45 Days', days: 45 },
  { label: '3 Months', days: 90 },
  { label: '6 Months', days: 180 },
  { label: '12 Months', days: 365 },
];

async function ga4Request(path: string, options: RequestInit = {}) {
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

export function GA4() {
  const [status, setStatus] = useState<GA4Status>({
    connected: false,
    accountName: null,
    connectedAt: null,
    propertyId: null,
  });

  const [summary, setSummary] = useState<GA4Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState('');
  const [selectedDays, setSelectedDays] = useState(7);
  const [showDateRangeMenu, setShowDateRangeMenu] = useState(false);

  const loadGA4Data = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const statusData = await ga4Request('/integrations/ga4/status');

      setStatus(statusData);

      if (statusData.connected) {
        const summaryData = await ga4Request(
          `/integrations/ga4/summary?days=${selectedDays}`
        );

        if (summaryData.available) {
          setSummary(summaryData);
        } else {
          setSummary(null);
          setError(
            summaryData.message || 'Analytics data is not available yet.'
          );
        }
      } else {
        setSummary(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load Google Analytics data.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDays]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get('error')) {
      setError(`Google connection failed: ${params.get('error')}`);

      window.history.replaceState(
        {},
        '',
        window.location.pathname
      );
    }

    if (params.get('connected') === '1') {
      window.history.replaceState(
        {},
        '',
        window.location.pathname
      );
    }

    loadGA4Data();
  }, [loadGA4Data]);

  const handleConnect = async () => {
    setConnecting(true);
    setError('');

    try {
      const result = await ga4Request('/integrations/ga4/connect');

      if (!result.authUrl) {
        throw new Error('Google authorization URL was not returned.');
      }

      window.location.assign(result.authUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start Google Analytics connection.'
      );

      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to disconnect Google Analytics?'
    );

    if (!confirmed) return;

    setDisconnecting(true);
    setError('');

    try {
      await ga4Request('/integrations/ga4/disconnect', {
        method: 'POST',
      });

      setStatus({
        connected: false,
        accountName: null,
        connectedAt: null,
        propertyId: null,
      });

      setSummary(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not disconnect Google Analytics.'
      );
    } finally {
      setDisconnecting(false);
    }
  };

  const totals = summary?.totals;

  const trafficData = (summary?.daily || []).map((day) => ({
    ...day,
    chartDate: day.date.slice(5),
  }));

  const selectedRange =
    dateRanges.find((range) => range.days === selectedDays)?.label || '7 Days';

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px] mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50">
            <BarChart3 className="h-5 w-5 text-orange-600" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Google Analytics 4
            </h1>

            <p className="text-sm text-slate-500">
              {status.connected
                ? summary?.propertyName || status.accountName
                : 'Connect your Google Analytics property'}
            </p>
          </div>
        </div>

        {status.connected && (
          <div className="flex items-center gap-2">
            <button
              onClick={loadGA4Data}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>

            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Unlink className="h-4 w-4" />
              {disconnecting ? 'Disconnecting...' : 'Disconnect'}
            </button>
          </div>
        )}
      </div>

      {/* Connection status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Google Analytics Connection
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {status.connected
                ? `Connected to ${status.accountName || 'Google Analytics'}`
                : 'Connect your Google account to fetch live Analytics data.'}
            </p>

            {status.connected && status.propertyId && (
              <p className="mt-1 text-xs text-slate-400">
                Property ID: {status.propertyId}
              </p>
            )}
          </div>

          {status.connected ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Connected
            </span>
          ) : (
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              <Link2 className="h-4 w-4" />
              {connecting ? 'Connecting...' : 'Connect Google Analytics'}
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading Google Analytics data...
        </div>
      )}

      {/* Not connected */}
      {!loading && !status.connected && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-orange-500" />

          <h3 className="mt-3 font-semibold text-slate-900">
            Connect your Google Analytics account
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Sign in with the Gmail account that has access to your GA4 property.
          </p>

          <button
            onClick={handleConnect}
            disabled={connecting}
            className="mt-5 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {connecting ? 'Connecting...' : 'Connect with Google'}
          </button>
        </div>
      )}

      {/* Live Analytics */}
      {!loading && status.connected && summary && (
        <>
          {/* Date range selector */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Analytics Date Range
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select the period you want to view.
                </p>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setShowDateRangeMenu((previous) => !previous)
                  }
                  disabled={loading}
                  aria-expanded={showDateRangeMenu}
                  className="flex min-w-[170px] items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  <span>{selectedRange}</span>

                  <svg
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      showDateRangeMenu ? 'rotate-180' : ''
                    }`}
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      d="M5 7.5L10 12.5L15 7.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {showDateRangeMenu && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-[190px] overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
                    {dateRanges.map((range) => (
                      <button
                        key={range.days}
                        type="button"
                        onClick={() => {
                          setSelectedDays(range.days);
                          setShowDateRangeMenu(false);
                        }}
                        className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${
                          selectedDays === range.days
                            ? 'bg-orange-50 font-semibold text-orange-600'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {range.label}

                        {selectedDays === range.days && (
                          <span className="text-orange-600">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              {summary.dateRange || `Last ${selectedDays} days`} · Live Google Analytics data
            </p>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Users"
              value={formatNumber(totals?.users || 0)}
              icon={<Users className="h-5 w-5" />}
            />

            <MetricCard
              label="Sessions"
              value={formatNumber(totals?.sessions || 0)}
              icon={<Eye className="h-5 w-5" />}
            />

            <MetricCard
              label="Conversions"
              value={formatNumber(totals?.conversions || 0)}
              icon={<ShoppingCart className="h-5 w-5" />}
            />

            <MetricCard
              label="Revenue"
              value={formatCurrency(totals?.revenue || 0)}
              icon={<TrendingUp className="h-5 w-5" />}
            />
          </div>

          {/* Traffic chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              Users & Sessions
            </h3>

            <p className="text-xs text-slate-500 mb-4">
              {summary.dateRange || `Last ${selectedDays} days`}
            </p>

            {trafficData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trafficData}>
                  <defs>
                    <linearGradient
                      id="usersGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#f97316"
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="95%"
                        stopColor="#f97316"
                        stopOpacity={0}
                      />
                    </linearGradient>

                    <linearGradient
                      id="sessionsGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#3b82f6"
                        stopOpacity={0.15}
                      />
                      <stop
                        offset="95%"
                        stopColor="#3b82f6"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="chartDate"
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="users"
                    name="Users"
                    stroke="#f97316"
                    strokeWidth={2}
                    fill="url(#usersGrad)"
                  />

                  <Area
                    type="monotone"
                    dataKey="sessions"
                    name="Sessions"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#sessionsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-sm text-slate-500">
                No daily Analytics data was returned for this period.
              </p>
            )}
          </div>

          {/* Daily data table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Daily Analytics Performance
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      'Date',
                      'Users',
                      'Sessions',
                      'Conversions',
                      'Revenue',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-right first:text-left text-xs font-semibold text-slate-600"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {trafficData.map((day) => (
                    <tr key={day.date}>
                      <td className="px-4 py-3 text-sm text-slate-700">
                        {day.date}
                      </td>

                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {formatNumber(day.users)}
                      </td>

                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {formatNumber(day.sessions)}
                      </td>

                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {formatNumber(day.conversions)}
                      </td>

                      <td className="px-4 py-3 text-right text-sm font-medium text-slate-900">
                        {formatCurrency(day.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Connected but report unavailable */}
      {!loading && status.connected && !summary && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            Your Google account is connected, but Analytics report data is not available.
          </p>

          <button
            onClick={loadGA4Data}
            className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="text-orange-600">{icon}</div>
      </div>

      <p className="text-xl font-bold text-slate-900">{value}</p>
    </div>
  );
}