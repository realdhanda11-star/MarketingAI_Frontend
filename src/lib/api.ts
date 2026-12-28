
const API_URL = import.meta.env.VITE_API_URL || '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
}

async function request<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${res.status})`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json();
}

export const api = {
  // Authentication
  auth: {
    signup: (data: any) =>
      request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    login: (data: any) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    me: () => request('/auth/me'),

    updateProfile: (data: any) =>
      request('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },

  // Main dashboard
  dashboard: {
    get: () => request('/dashboard'),
  },

  // Campaigns
  campaigns: {
    list: (platform?: string) =>
      request(
        `/campaigns${platform ? `?platform=${encodeURIComponent(platform)}` : ''}`
      ),

    keywords: (platform?: string) =>
      request(
        `/campaigns/keywords${platform ? `?platform=${encodeURIComponent(platform)}` : ''}`
      ),
  },

  // Alerts
  alerts: {
    list: (severity?: string) =>
      request(
        `/alerts${
          severity && severity !== 'all'
            ? `?severity=${encodeURIComponent(severity)}`
            : ''
        }`
      ),

    markRead: (id: string) =>
      request(`/alerts/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }),

    markAllRead: () =>
      request('/alerts/read-all', {
        method: 'PATCH',
      }),
  },

  // Reports
  reports: {
    list: (type?: string) =>
      request(
        `/reports${
          type && type !== 'all'
            ? `?type=${encodeURIComponent(type)}`
            : ''
        }`
      ),

    get: (id: string) =>
      request(`/reports/${encodeURIComponent(id)}`),
  },

  // AI Assistant
  ai: {
    chat: (message: string) =>
      request('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message }),
      }),

    history: () => request('/ai/history'),
  },

  // Settings
  settings: {
    accounts: () => request('/settings/accounts'),

    toggleAccount: (id: string) =>
      request(`/settings/accounts/${encodeURIComponent(id)}/toggle`, {
        method: 'PATCH',
      }),
  },

  // Integrations
  integrations: {
    // Sync
    syncAll: () =>
      request('/integrations/sync/all', {
        method: 'POST',
      }),

    syncGoogleAds: () =>
      request('/integrations/sync/google-ads', {
        method: 'POST',
      }),

    syncMetaAds: () =>
      request('/integrations/sync/meta-ads', {
        method: 'POST',
      }),

    syncShopify: () =>
      request('/integrations/sync/shopify', {
        method: 'POST',
      }),

    // Google Ads
    googleAdsConnect: () =>
      request('/integrations/google-ads/connect'),

    googleAdsStatus: () =>
      request('/integrations/google-ads/status'),

    googleAdsDisconnect: () =>
      request('/integrations/google-ads/disconnect', {
        method: 'POST',
      }),

    // Meta Ads
    metaAdsConnect: () =>
      request('/integrations/meta-ads/connect'),

    metaAdsStatus: () =>
      request('/integrations/meta-ads/status'),

    metaAdsDisconnect: () =>
      request('/integrations/meta-ads/disconnect', {
        method: 'POST',
      }),

    // Shopify
    shopifyConnect: (data: any) =>
      request('/integrations/shopify/connect', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    shopifyStatus: () =>
      request('/integrations/shopify/status'),

    shopifyDisconnect: () =>
      request('/integrations/shopify/disconnect', {
        method: 'POST',
      }),

    // Google Analytics 4
    ga4Connect: () =>
      request('/integrations/ga4/connect'),

    ga4Status: () =>
      request('/integrations/ga4/status'),

    ga4Disconnect: () =>
      request('/integrations/ga4/disconnect', {
        method: 'POST',
      }),

    ga4Summary: (days: number = 7) =>
      request(`/integrations/ga4/summary?days=${days}`),

    // Merchant Center
    merchantCenterConnect: () =>
      request('/integrations/merchant-center/connect'),

    merchantCenterStatus: () =>
      request('/integrations/merchant-center/status'),

    merchantCenterProducts: () =>
      request('/integrations/merchant-center/products'),

    merchantCenterDisconnect: () =>
      request('/integrations/merchant-center/disconnect', {
        method: 'POST',
      }),

    // Google Tag Manager
    gtmConnect: () =>
      request('/integrations/gtm/connect'),

    gtmStatus: () =>
      request('/integrations/gtm/status'),

    gtmAccounts: () =>
      request('/integrations/gtm/accounts'),

    gtmDisconnect: () =>
      request('/integrations/gtm/disconnect', {
        method: 'POST',
      }),
  },

  // Website content
  content: {
    get: () => request('/content'),

    update: (data: any) =>
      request('/content', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },
};
