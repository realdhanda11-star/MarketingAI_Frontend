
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
  ShoppingBag,
  Package,
  AlertTriangle,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  RefreshCw,
  Loader2,
  Users,
  RotateCcw,
} from 'lucide-react';

import { KpiCard } from '@/components/ui/KpiCard';
import { ShopifyConnectCard } from '@/components/ShopifyConnectCard';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';

type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  inventory: number;
  unitsSold: number | null;
  revenue: number | null;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
};

type RevenuePoint = {
  date: string;
  revenue: number;
  orders: number;
};

const numberValue = (...values: any[]): number => {
  for (const value of values) {
    const number = Number(value);
    if (value !== null && value !== undefined && value !== '' && Number.isFinite(number)) {
      return number;
    }
  }

  return 0;
};

const getArray = (...values: any[]): any[] => {
  return values.find(Array.isArray) || [];
};

const getProductInventory = (product: any): number => {
  const variants = getArray(product.variants);

  if (product.inventoryQuantity !== undefined) {
    return numberValue(product.inventoryQuantity);
  }

  if (product.inventory_quantity !== undefined) {
    return numberValue(product.inventory_quantity);
  }

  if (product.totalInventory !== undefined) {
    return numberValue(product.totalInventory);
  }

  if (product.inventory !== undefined) {
    return numberValue(product.inventory);
  }

  return variants.reduce(
    (total, variant) =>
      total + numberValue(
        variant.inventoryQuantity,
        variant.inventory_quantity,
        variant.inventory
      ),
    0
  );
};

const normalizeProduct = (product: any, index: number): Product => {
  const inventory = getProductInventory(product);

  const price = numberValue(
    product.price,
    product.minPrice,
    product.variants?.[0]?.price
  );

  let status: Product['status'] = 'in-stock';

  if (inventory <= 0) {
    status = 'out-of-stock';
  } else if (inventory < 20) {
    status = 'low-stock';
  }

  return {
    id: String(product.id ?? product.productId ?? index),
    name: product.name || product.title || 'Unnamed product',
    sku: product.sku || product.variants?.[0]?.sku || '—',
    price,
    inventory,
    unitsSold:
      product.unitsSold !== undefined
        ? numberValue(product.unitsSold)
        : product.quantitySold !== undefined
          ? numberValue(product.quantitySold)
          : null,
    revenue:
      product.revenue !== undefined
        ? numberValue(product.revenue)
        : null,
    status,
  };
};

const getOrderDate = (order: any): Date | null => {
  const rawDate =
    order.createdAt ||
    order.created_at ||
    order.processedAt ||
    order.processed_at;

  if (!rawDate) return null;

  const date = new Date(rawDate);

  return Number.isNaN(date.getTime()) ? null : date;
};

const getOrderRevenue = (order: any): number => {
  return numberValue(
    order.totalPrice,
    order.total_price,
    order.total,
    order.currentTotalPrice,
    order.amount
  );
};

export function Shopify() {
  const [products, setProducts] = useState<Product[]>([]);
  const [revenueData, setRevenueData] = useState<RevenuePoint[]>([]);
  const [revenue, setRevenue] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [averageOrderValue, setAverageOrderValue] = useState(0);
  const [returningCustomers, setReturningCustomers] = useState<number | null>(null);
  const [refundRate, setRefundRate] = useState<number | null>(null);
  const [storeDomain, setStoreDomain] = useState('');
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const loadShopifyData = useCallback(async (runSync = false) => {
    setError('');

    try {
      if (runSync) {
        setSyncing(true);
        await api.integrations.syncShopify();
      } else {
        setLoading(true);
      }

      const [status, dashboard] = await Promise.all([
        api.integrations.shopifyStatus(),
        api.dashboard.get(),
      ]);

      setConnected(Boolean(status.connected));
      setStoreDomain(
        status.shopDomain || status.accountName || ''
      );

      if (!status.connected) {
        setProducts([]);
        setRevenueData([]);
        setRevenue(0);
        setOrdersCount(0);
        setAverageOrderValue(0);
        return;
      }

      const shopify = dashboard.shopify || {};

      const productList = getArray(
        shopify.products,
        shopify.productList,
        shopify.items
      );

      const normalizedProducts = productList.map(normalizeProduct);

      setProducts(normalizedProducts);

      const orders = getArray(
        shopify.orders,
        shopify.orderList
      );

      const totalRevenue = numberValue(
        shopify.revenue,
        shopify.totalRevenue,
        shopify.total_sales,
        shopify.totalSales
      );

      const totalOrders = numberValue(
        shopify.ordersCount,
        shopify.totalOrders,
        shopify.orderCount,
        orders.length
      );

      const aov = numberValue(
        shopify.aov,
        shopify.averageOrderValue,
        shopify.average_order_value,
        totalOrders > 0 ? totalRevenue / totalOrders : 0
      );

      setRevenue(totalRevenue);
      setOrdersCount(totalOrders);
      setAverageOrderValue(aov);

      setReturningCustomers(
        shopify.returningCustomerRate !== undefined
          ? numberValue(shopify.returningCustomerRate)
          : shopify.returningCustomersPercentage !== undefined
            ? numberValue(shopify.returningCustomersPercentage)
            : null
      );

      setRefundRate(
        shopify.refundRate !== undefined
          ? numberValue(shopify.refundRate)
          : null
      );

      const dailyTotals = new Map<string, RevenuePoint>();

      orders.forEach((order: any) => {
        const date = getOrderDate(order);
        if (!date) return;

        const key = date.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });

        const current = dailyTotals.get(key) || {
          date: key,
          revenue: 0,
          orders: 0,
        };

        current.revenue += getOrderRevenue(order);
        current.orders += 1;

        dailyTotals.set(key, current);
      });

      const chartData = Array.from(dailyTotals.values()).slice(-7);
      setRevenueData(chartData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load Shopify data.'
      );
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadShopifyData();
  }, [loadShopifyData]);

  const lowStock = products.filter(
    (product) =>
      product.status === 'low-stock' ||
      product.status === 'out-of-stock'
  ).length;

  const bestSeller = [...products]
    .filter((product) => product.unitsSold !== null)
    .sort((a, b) => (b.unitsSold || 0) - (a.unitsSold || 0))[0];

  const insights = products
    .filter((product) => product.status !== 'in-stock')
    .map((product) => ({
      title:
        product.status === 'out-of-stock'
          ? `${product.name} is out of stock`
          : `${product.name} has low inventory`,
      description:
        product.status === 'out-of-stock'
          ? 'This product currently has no available inventory. Check restocking.'
          : `Only ${product.inventory} units are available. Consider restocking.`,
      impact: product.status === 'out-of-stock' ? 'high' : 'medium',
    }));

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
            <ShoppingBag className="h-5 w-5 text-emerald-600" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">Shopify</h1>
            <p className="text-sm text-slate-500">
              {storeDomain || 'Connect your Shopify store'}
            </p>
          </div>
        </div>

        {connected && (
          <button
            type="button"
            onClick={() => loadShopifyData(true)}
            disabled={syncing}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {syncing ? 'Syncing...' : 'Sync Data'}
          </button>
        )}
      </div>

      <ShopifyConnectCard />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!connected ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <ShoppingBag className="h-10 w-10 mx-auto mb-3 text-slate-300" />
          <h3 className="text-sm font-semibold text-slate-900">
            Shopify is not connected
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Connect your store to view your real products, orders and revenue.
          </p>
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 flex items-center justify-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <p className="text-sm text-slate-500">Loading Shopify data...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Revenue"
              value={formatCurrency(revenue)}
              change={0}
              icon={<DollarSign className="h-5 w-5" />}
            />

            <KpiCard
              label="Orders"
              value={String(ordersCount)}
              change={0}
              icon={<ShoppingCart className="h-5 w-5" />}
            />

            <KpiCard
              label="AOV"
              value={formatCurrency(averageOrderValue)}
              change={0}
              icon={<TrendingUp className="h-5 w-5" />}
            />

            <KpiCard
              label="Low Stock Items"
              value={String(lowStock)}
              change={0}
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-xs text-slate-500">Returning Customers</p>
              </div>
              <p className="text-lg font-bold text-slate-900">
                {returningCustomers === null
                  ? '—'
                  : `${returningCustomers}%`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-xs text-slate-500">Refund Rate</p>
              </div>
              <p className="text-lg font-bold text-slate-900">
                {refundRate === null ? '—' : `${refundRate}%`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <Package className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-xs text-slate-500">Total Products</p>
              </div>
              <p className="text-lg font-bold text-slate-900">
                {products.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-xs text-slate-500">Best Seller</p>
              </div>
              <p className="text-sm font-bold text-slate-900 truncate">
                {bestSeller?.name || '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              Revenue & Orders
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Based on available Shopify order data
            </p>

            {revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="shopRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `${value / 1000}K`}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}
                    formatter={(value: any) =>
                      formatCurrency(Number(value))
                    }
                  />

                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#shopRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[240px] flex items-center justify-center text-sm text-slate-400">
                No order history available for the chart.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">
                Products
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">SKU</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Price</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Inventory</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Units Sold</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Revenue</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">
                        {product.name}
                      </td>

                      <td className="px-4 py-3 text-sm text-slate-500">
                        {product.sku}
                      </td>

                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-4 py-3 text-right text-sm">
                        <span
                          className={
                            product.inventory === 0
                              ? 'text-red-600 font-semibold'
                              : product.inventory < 20
                                ? 'text-amber-600 font-medium'
                                : 'text-slate-700'
                          }
                        >
                          {product.inventory}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {product.unitsSold === null ? '—' : product.unitsSold}
                      </td>

                      <td className="px-4 py-3 text-right text-sm font-medium text-slate-900">
                        {product.revenue === null
                          ? '—'
                          : formatCurrency(product.revenue)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Badge
                          variant={
                            product.status === 'in-stock'
                              ? 'success'
                              : product.status === 'low-stock'
                                ? 'warning'
                                : 'critical'
                          }
                        >
                          {product.status === 'in-stock'
                            ? 'In Stock'
                            : product.status === 'low-stock'
                              ? 'Low Stock'
                              : 'Out of Stock'}
                        </Badge>
                      </td>
                    </tr>
                  ))}

                  {products.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-sm text-slate-400"
                      >
                        No Shopify products returned. Try syncing again.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-emerald-600" />
              Inventory Insights
            </h3>

            <div className="space-y-3">
              {insights.map((insight, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3"
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-lg shrink-0',
                      insight.impact === 'high' ? 'bg-red-50' : 'bg-amber-50'
                    )}
                  >
                    <AlertTriangle
                      className={cn(
                        'h-4 w-4',
                        insight.impact === 'high'
                          ? 'text-red-600'
                          : 'text-amber-600'
                      )}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {insight.title}
                      </p>

                      <Badge
                        variant={
                          insight.impact === 'high' ? 'critical' : 'warning'
                        }
                        className="text-[10px]"
                      >
                        {insight.impact}
                      </Badge>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {insight.description}
                    </p>
                  </div>
                </div>
              ))}

              {insights.length === 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                  No low-stock or out-of-stock products were reported.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
