import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle,
  Clock,
  Code2,
  Eye,
  Globe,
  MousePointerClick,
  Package,
  RefreshCw,
  ShoppingCart,
  Target,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';

import { api } from '@/lib/api';

type Campaign = {
  _id?: string;
  id?: string;
  name?: string;
  platform?: string;
  status?: string;
  spend?: number;
  revenue?: number;
  clicks?: number;
  impressions?: number;
  conversions?: number;
};

type AlertItem = {
  id: string;
  severity?: string;
  platform?: string;
  title?: string;
  description?: string;
  isRead?: boolean;
};

type PlatformMetrics = {
  spend?: number;
  revenue?: number;
  clicks?: number;
  impressions?: number;
  conversions?: number;
  reach?: number;
};

type DashboardData = {
  kpis?: {
    spend?: number;
    revenue?: number;
    roas?: number;
    orders?: number;
    aov?: number;
  };

  platformBreakdown?: Record<string, PlatformMetrics>;

  googleAds?: {
    connected?: boolean;
    campaigns?: Campaign[];
    totals?: PlatformMetrics;
  };

  metaAds?: {
    connected?: boolean;
    campaigns?: Campaign[];
    totals?: PlatformMetrics;
  };

  ga4?: {
    connected?: boolean;
    propertyName?: string;
    propertyId?: string;
    dateRange?: string;
    totals?: {
      users?: number;
      sessions?: number;
      conversions?: number;
      revenue?: number;
    };
  };

  merchantCenter?: {
    connected?: boolean;
    totalProducts?: number;
    products?: any[];
  };

  gtm?: {
    connected?: boolean;
    accounts?: any[];
    totalAccounts?: number;
    totalContainers?: number;
    totalTags?: number;
    totalTriggers?: number;
    totalVariables?: number;
  };

  shopify?: {
    totalOrders?: number;
    totalRevenue?: number;
  };

  campaigns?: Campaign[];
  alerts?: AlertItem[];
};

const formatNumber = (value: number | undefined) =>
  Number(value || 0).toLocaleString('en-IN');

const formatCurrency = (value: number | undefined) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDecimal = (value: number | undefined) =>
  Number(value || 0).toFixed(2);

function getConnectionStatus(connected?: boolean) {
  return connected === true;
}

function StatusBadge({ connected }: { connected?: boolean }) {
  if (connected === true) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
        <CheckCircle size={13} />
        Connected
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
      <XCircle size={13} />
      Not connected
    </span>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: any;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>

      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function IntegrationCard({
  title,
  description,
  icon: Icon,
  connected,
  children,
}: {
  title: string;
  description: string;
  icon: any;
  connected?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-slate-100 p-3 text-slate-700">
            <Icon size={22} />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </div>
        </div>

        <StatusBadge connected={connected} />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        {children}
      </div>
    </div>
  );
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const response = await api.dashboard.get();

      setData(response);
    } catch (err: any) {
      console.error('Dashboard loading error:', err);
      setError(err?.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const campaigns = data?.campaigns || [];
  const alerts = data?.alerts || [];

  const googleCampaigns =
    data?.googleAds?.campaigns ||
    campaigns.filter((item) => item.platform === 'google-ads');

  const metaCampaigns =
    data?.metaAds?.campaigns ||
    campaigns.filter((item) => item.platform === 'meta-ads');

  const googleMetrics =
    data?.googleAds?.totals ||
    data?.platformBreakdown?.['google-ads'] ||
    {};

  const metaMetrics =
    data?.metaAds?.totals ||
    data?.platformBreakdown?.['meta-ads'] ||
    {};

  const ga4Metrics = data?.ga4?.totals || {};

  const totalSpend = data?.kpis?.spend;
  const totalRevenue = data?.kpis?.revenue;
  const totalRoas = data?.kpis?.roas;
  const totalOrders = data?.kpis?.orders;
  const averageOrderValue = data?.kpis?.aov;

  const ga4Connected = getConnectionStatus(data?.ga4?.connected);
  const googleConnected = getConnectionStatus(
    data?.googleAds?.connected
  );
  const metaConnected = getConnectionStatus(
    data?.metaAds?.connected
  );
  const merchantConnected = getConnectionStatus(
    data?.merchantCenter?.connected
  );
  const gtmConnected = getConnectionStatus(data?.gtm?.connected);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw
            className="mx-auto animate-spin text-blue-600"
            size={32}
          />
          <p className="mt-3 text-sm text-slate-600">
            Loading your live dashboard data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Marketing Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Your marketing performance and connected platforms.
          </p>
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertCircle
            size={20}
            className="mt-0.5 text-red-600"
          />

          <div>
            <p className="font-medium text-red-800">
              Dashboard could not load
            </p>

            <p className="mt-1 text-sm text-red-700">{error}</p>

            <button
              onClick={() => loadDashboard()}
              className="mt-2 text-sm font-semibold text-red-800 underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Main KPIs */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Activity size={18} className="text-slate-600" />
          <h2 className="font-semibold text-slate-900">
            Advertising and sales overview
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            title="Total Ad Spend"
            value={
              totalSpend !== undefined
                ? formatCurrency(totalSpend)
                : '—'
            }
            description="Google Ads + Meta Ads"
            icon={Wallet}
          />

          <MetricCard
            title="Ad Revenue"
            value={
              totalRevenue !== undefined
                ? formatCurrency(totalRevenue)
                : '—'
            }
            description="Revenue reported by ad campaigns"
            icon={TrendingUp}
          />

          <MetricCard
            title="ROAS"
            value={
              totalRoas !== undefined
                ? `${formatDecimal(totalRoas)}x`
                : '—'
            }
            description="Ad revenue divided by ad spend"
            icon={Target}
          />

          <MetricCard
            title="Orders"
            value={
              totalOrders !== undefined
                ? formatNumber(totalOrders)
                : '—'
            }
            description="Orders reported by connected store"
            icon={ShoppingCart}
          />

          <MetricCard
            title="Average Order Value"
            value={
              averageOrderValue !== undefined
                ? formatCurrency(averageOrderValue)
                : '—'
            }
            description="Average revenue per order"
            icon={BarChart3}
          />
        </div>
      </div>

      {/* Advertising platforms */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Zap size={18} className="text-slate-600" />
          <h2 className="font-semibold text-slate-900">
            Advertising platforms
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Google Ads */}
          <IntegrationCard
            title="Google Ads"
            description="Campaign performance"
            icon={Globe}
            connected={googleConnected}
          >
            {googleConnected ? (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Spend</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatCurrency(googleMetrics.spend)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Revenue</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatCurrency(googleMetrics.revenue)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Clicks</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatNumber(googleMetrics.clicks)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Conversions</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatNumber(googleMetrics.conversions)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm text-slate-500">
                    Campaigns
                  </span>

                  <span className="font-semibold text-slate-900">
                    {googleCampaigns.length}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Connect Google Ads to display live campaign performance.
              </p>
            )}
          </IntegrationCard>

          {/* Meta Ads */}
          <IntegrationCard
            title="Meta Ads"
            description="Facebook and Instagram advertising"
            icon={Eye}
            connected={metaConnected}
          >
            {metaConnected ? (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Spend</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatCurrency(metaMetrics.spend)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Revenue</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatCurrency(metaMetrics.revenue)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Clicks</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatNumber(metaMetrics.clicks)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Conversions</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatNumber(metaMetrics.conversions)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm text-slate-500">
                    Campaigns
                  </span>

                  <span className="font-semibold text-slate-900">
                    {metaCampaigns.length}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Connect Meta Ads to display live campaign performance.
              </p>
            )}
          </IntegrationCard>
        </div>
      </div>

      {/* Analytics and product platforms */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <BarChart3 size={18} className="text-slate-600" />
          <h2 className="font-semibold text-slate-900">
            Analytics and business platforms
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* GA4 */}
          <IntegrationCard
            title="Google Analytics 4"
            description="Website traffic and conversions"
            icon={Users}
            connected={ga4Connected}
          >
            {ga4Connected ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">Property</p>
                  <p className="mt-1 break-all text-sm font-semibold text-slate-900">
                    {data?.ga4?.propertyName || 'Connected property'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Users</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {formatNumber(ga4Metrics.users)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Sessions</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {formatNumber(ga4Metrics.sessions)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Conversions</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {formatNumber(ga4Metrics.conversions)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Revenue</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {formatCurrency(ga4Metrics.revenue)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-400">
                  Period: {data?.ga4?.dateRange || 'Last 7 days'}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Connect GA4 to see website users, sessions and conversions.
              </p>
            )}
          </IntegrationCard>

          {/* Merchant Center */}
          <IntegrationCard
            title="Merchant Center"
            description="Products and inventory"
            icon={Package}
            connected={merchantConnected}
          >
            {merchantConnected ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Total products
                  </p>

                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {formatNumber(
                      data?.merchantCenter?.totalProducts ??
                      data?.merchantCenter?.products?.length
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm text-slate-500">
                    Product data
                  </span>

                  <span className="text-sm font-medium text-green-700">
                    Available
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Connect Merchant Center to view your product catalogue.
              </p>
            )}
          </IntegrationCard>

          {/* GTM */}
          <IntegrationCard
            title="Google Tag Manager"
            description="Tags and tracking configuration"
            icon={Code2}
            connected={gtmConnected}
          >
            {gtmConnected ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">
                    GTM accounts
                  </p>

                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {formatNumber(
                      data?.gtm?.totalAccounts ??
                      data?.gtm?.accounts?.length
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Containers</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {data?.gtm?.totalContainers !== undefined
                        ? formatNumber(data.gtm.totalContainers)
                        : '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Tags</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {data?.gtm?.totalTags !== undefined
                        ? formatNumber(data.gtm.totalTags)
                        : '—'}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-400">
                  GTM tracks your website configuration, not ad performance.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Connect GTM to view your accounts and tracking setup.
              </p>
            )}
          </IntegrationCard>
        </div>
      </div>

      {/* Campaign table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              Campaign performance
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Campaign data returned by your connected advertising platforms.
            </p>
          </div>

          <BarChart3 size={20} className="text-slate-400" />
        </div>

        {campaigns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Campaign</th>
                  <th className="px-5 py-3 font-medium">Platform</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Spend</th>
                  <th className="px-5 py-3 font-medium">Revenue</th>
                  <th className="px-5 py-3 font-medium">ROAS</th>
                  <th className="px-5 py-3 font-medium">Clicks</th>
                  <th className="px-5 py-3 font-medium">Conversions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {campaigns.map((campaign, index) => {
                  const spend = Number(campaign.spend || 0);
                  const revenue = Number(campaign.revenue || 0);
                  const roas = spend > 0 ? revenue / spend : 0;

                  return (
                    <tr
                      key={
                        campaign._id ||
                        campaign.id ||
                        `${campaign.name}-${index}`
                      }
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {campaign.name || 'Unnamed campaign'}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {campaign.platform || '—'}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {campaign.status || 'Unknown'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {formatCurrency(spend)}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {formatCurrency(revenue)}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-900">
                        {formatDecimal(roas)}x
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {formatNumber(campaign.clicks)}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {formatNumber(campaign.conversions)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center">
            <BarChart3
              size={32}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 font-medium text-slate-700">
              No campaign data available
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Connect Google Ads or Meta Ads to display campaigns here.
            </p>
          </div>
        )}
      </div>

      {/* Alerts */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              Recent alerts
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Alerts received from your backend.
            </p>
          </div>

          <AlertTriangle size={20} className="text-slate-400" />
        </div>

        {alerts.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {alerts.map((alert, index) => (
              <div
                key={alert.id || index}
                className="flex items-start gap-3 p-4"
              >
                <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                  <AlertCircle size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">
                      {alert.title || 'Dashboard alert'}
                    </p>

                    {alert.severity && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">
                        {alert.severity}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {alert.description || 'No additional details.'}
                  </p>

                  {alert.platform && (
                    <p className="mt-1 text-xs text-slate-400">
                      Platform: {alert.platform}
                    </p>
                  )}
                </div>

                {!alert.isRead && (
                  <span className="mt-1 h-2 w-2 rounded-full bg-blue-500" />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <CheckCircle
              size={30}
              className="mx-auto text-green-500"
            />

            <p className="mt-2 text-sm text-slate-600">
              No recent alerts.
            </p>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-4">
        <Clock size={16} className="mt-0.5 text-slate-400" />

        <p className="text-xs leading-5 text-slate-500">
          Dashboard values are displayed from the API response. A blank
          value or dash means the backend has not returned that metric.
          Make sure each integration is connected and its backend service
          is returning the required data.
        </p>
      </div>
    </div>
  );
}

export default Dashboard;