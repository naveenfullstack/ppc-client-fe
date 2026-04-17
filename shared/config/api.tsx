import axios from 'axios';
import Cookies from 'js-cookie';

// Environment selector - change this to switch between environments
type Environment = 'prod' | 'qa';
export const ACTIVE_ENV: Environment = 'qa'; // Change this to 'prod' or 'qa' as needed

// PayPal Configuration
export const PAYPAL_CONFIG = {
  isProd: (ACTIVE_ENV as Environment) === 'prod',
  clientId: {
    sandbox: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID_SANDBOX || '',
    prod: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID_LIVE || '',
  },
  apiKey: {
    sandbox: process.env.NEXT_PUBLIC_PAYPAL_API_KEY_SANDBOX || '',
    prod: process.env.NEXT_PUBLIC_PAYPAL_API_KEY_LIVE || '',
  },
  get getClientId() {
    return this.isProd ? this.clientId.prod : this.clientId.sandbox;
  },
  get getApiKey() {
    return this.isProd ? this.apiKey.prod : this.apiKey.sandbox;
  }
};

// Enable or disable cache for all hooks (react-query) via env var
export const API_CACHE_ENABLED = process.env.NEXT_PUBLIC_API_CACHE_ENABLED !== 'false';

// API Base URLs for different environments
const ENV_URLS = {
  prod: {
    MAIN: 'https://api.pepcut.com',
    ADMIN: 'https://api.admin.pepcut.com'
  },
  qa: {
    MAIN: 'https://qa.api.pepcut.com', // Update with your dev URL
    ADMIN: 'https://k64n9ocxj7.execute-api.us-east-1.amazonaws.com'
  },
};

// Get active environment URLs
export const API_BASE_URLS = ENV_URLS[ACTIVE_ENV];

// Client Url
export const CLIENT_BASE_URL = `https://pepcut.com`;

// API Headers
export const API_HEADERS = {
  'Content-Type': 'application/json',
  'apiKey': process.env.NEXT_PUBLIC_API_KEY || 'key-2025',
  'clientId': process.env.NEXT_PUBLIC_CLIENT_ID || 'web-app',
};

// 2Checkout Configuration
export const TWO_CHECKOUT_CONFIG = {
  merchantCode: process.env.NEXT_PUBLIC_2CHECKOUT_MERCHANT_CODE || '',
  isSandbox: process.env.NEXT_PUBLIC_2CHECKOUT_SANDBOX === 'true',
  scriptUrls: {
    sandbox: 'https://2pay-js.2checkout.com/v1/2pay.js',
    production: 'https://secure.2checkout.com/checkout/api/2co.min.js'
  },
  get scriptUrl() {
    return this.isSandbox ? this.scriptUrls.sandbox : this.scriptUrls.production;
  }
};

// API Endpoints with full URLs
export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URLS.MAIN}/main/auth/login`,
  SIGNUP: `${API_BASE_URLS.MAIN}/main/auth/signup`,
  GOOGLE_AUTH: `${API_BASE_URLS.MAIN}/main/auth/google`,
  PASSWORD_RESET_REQUEST: `${API_BASE_URLS.MAIN}/main/auth/forgot-password`,
  PASSWORD_RESET_CONFIRM: `${API_BASE_URLS.MAIN}/main/auth/verify-reset-otp`,
  PASSWORD_RESET: `${API_BASE_URLS.MAIN}/main/auth/reset-password`,
  LOGGED_SEND_OTP: `${API_BASE_URLS.MAIN}/main/shared/send-otp`,
  LOGGED_VERIFY_OTP: `${API_BASE_URLS.MAIN}/main/shared/verify-otp`,
  TWO_STEP_LOGIN: `${API_BASE_URLS.MAIN}/main/auth/two-step-login`,

  BILLING_BY_ID: (id: string) => `${API_BASE_URLS.ADMIN}/billing/${id}`,
  CARD_DETAILS: `${API_BASE_URLS.ADMIN}/billing/card-details`,

  EARLY_ACCESS: `${API_BASE_URLS.MAIN}/main/early-access`,
  MULTIPLE_BILLING: `${API_BASE_URLS.ADMIN}/billing/multiple`,
  WORK_REQ: `${API_BASE_URLS.MAIN}/main/workplaces/work-requests`,
  WORK_REQ_PROCESS_APPROVE: (requestId: string, processId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/work-requests/${requestId}/process/${processId}/approve`,
  USER_ANALYTICS: (workspaceId: string, projectId: string) => `${API_BASE_URLS.MAIN}/v1/analytics/overall?workspaceId=${workspaceId}&projectId=${projectId}`,
  WORK_REQ_UPDATE: (requestId: string, processId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/work-requests/${requestId}/process/${processId}`,

  WORKSPACE: `${API_BASE_URLS.MAIN}/main/workplaces`,
  WORKSPACE_GET: `${API_BASE_URLS.MAIN}/main/workplaces/get`,
  WORKSPACE_UPDATE: (id: string) => `${API_BASE_URLS.MAIN}/main/workplaces/${id}`,
  USER_DATA: `${API_BASE_URLS.MAIN}/main/auth/user-detail`,
  USER_DATA_UPDATE: `${API_BASE_URLS.MAIN}/main/auth/users`,
  SEND_OTP: `${API_BASE_URLS.MAIN}/main/auth/send-otp`,
  VERIFY_OTP: `${API_BASE_URLS.MAIN}/main/auth/verify-otp`,
  ANALYTICS: `${API_BASE_URLS.ADMIN}/analytics`,

  // Domain
  DOMAIN: `${API_BASE_URLS.MAIN}/main/domain`,
  DOMAIN_STATUS: `${API_BASE_URLS.MAIN}/main/domain/status`,
  DOMAIN_DELETE: (zoneId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/main/domain/remove/${workspaceId}/${zoneId}`,
  DNS: (zoneId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/main/domain/dns/${workspaceId}/${zoneId}`,
  DNS_ADD: (zoneId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/main/domain/dns/${workspaceId}/${zoneId}`,
  DNS_DELETE: (zoneId: string, workspaceId: string, recordId: string) => `${API_BASE_URLS.MAIN}/main/domain/dns/${workspaceId}/${zoneId}/${recordId}`,

  // Website SEO & Domains
  APP_DOMAIN: (websiteId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/${workspaceId}/${websiteId}/domains`,
  APP_DOMAIN_BY_ID: (websiteId: string, workspaceId: string, domainId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/${workspaceId}/${websiteId}/domains/${domainId}`,
  SEO: `${API_BASE_URLS.MAIN}/main/workplaces/seo`,
  ADD_SEO: (websiteId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/seo/${workspaceId}/${websiteId}`,
  REMOVE_SEO: (websiteId: string, workspaceId: string, seoId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/seo/${workspaceId}/${websiteId}/${seoId}`,
  ADD_WEBSITE: (workspaceId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/${workspaceId}/websites`,

  // Billing
  SET_DEFAULT_PAYMENT_METHOD: `${API_BASE_URLS.MAIN}/billing/payments/set-default`,
  SET_SECONDARY_PAYMENT_METHOD: `${API_BASE_URLS.MAIN}/billing/payments/set-secondary`,
  BUDGET: (billingId: string) => `${API_BASE_URLS.MAIN}/billing/budget/${billingId}`,
  PAYMENT_HISTORY: (workspaceId: string) => `${API_BASE_URLS.MAIN}/billing/payments/history?workspaceId=${workspaceId}`,
  SUBSCRIPTION_PLANS: (subscriptionId: string) => `${API_BASE_URLS.MAIN}/billing/plans/${subscriptionId}`,
  SUBSCRIPTION: (subscriptionId: string) => `${API_BASE_URLS.MAIN}/billing/${subscriptionId}`,

  // Marketplace
  MARKETPLACE: `${API_BASE_URLS.ADMIN}/apps/app-list`,
  MARKETPLACE_DETAILED: (appId: string) => `${API_BASE_URLS.ADMIN}/apps/detailed/${appId}`,
  INSTALL_APP: `${API_BASE_URLS.MAIN}/billing/apps/install`,
  CHNAGE_PLAN: `${API_BASE_URLS.MAIN}/billing/apps/change-plan`,
  UNINSTALL_APP: `${API_BASE_URLS.MAIN}/billing/apps/unsubscribe`,
  REACTIVATE_APP: `${API_BASE_URLS.MAIN}/billing/apps/reactivate`,

  // Password Manager
  PASSWORDS: `${API_BASE_URLS.MAIN}/main/passwords/`,
  PASSWORDS_BY_WORKSPACE_ID: (workspaceId: string) => `${API_BASE_URLS.MAIN}/main/passwords/${workspaceId}`,
  PASSWORDS_BY_ID: (passwordId: string) => `${API_BASE_URLS.MAIN}/main/passwords/${passwordId}`,

  // Media
  GET_FOLDERS: (workspaceId: string) => `${API_BASE_URLS.MAIN}/media/folders?workspaceId=${workspaceId}`,
  GET_FOLDER_TREE: (workspaceId: string) => `${API_BASE_URLS.MAIN}/media/folders/tree?workspaceId=${workspaceId}`,
  GET_FOLDER_PATH: (folderId: string) => `${API_BASE_URLS.MAIN}/media/folders/${folderId}/path`,
  UPDATE_FOLDER: (folderId: string) => `${API_BASE_URLS.MAIN}/media/folders/${folderId}`,
  DELETE_FOLDER: (folderId: string) => `${API_BASE_URLS.MAIN}/media/folders/${folderId}`,
  CREATE_FOLDER: `${API_BASE_URLS.MAIN}/media/folders`,
  ADD_GENERATED_URL: `${API_BASE_URLS.MAIN}/media/assets/generated-urls`,
  DELETE_GENERATED_URL: `${API_BASE_URLS.MAIN}/media/assets/generated-urls`,

  GET_MEDIA: (workspaceId: string, limit: number, page: number) => `${API_BASE_URLS.MAIN}/media/assets?workspaceId=${workspaceId}&limit=${limit || 50}&page=${page || 1}`,
  GET_MEDIA_NESTED: (workspaceId: string, folderId: string | null, limit: number, page: number) =>
    folderId
      ? `${API_BASE_URLS.MAIN}/media/assets/nested?workspaceId=${workspaceId}&folderId=${folderId}&limit=${limit || 50}&page=${page || 1}`
      : `${API_BASE_URLS.MAIN}/media/assets/nested?workspaceId=${workspaceId}&limit=${limit || 50}&page=${page || 1}`,
  FOLDER_MEDIA: (workspaceId: string, folderId: string, limit: number, page: number) => `${API_BASE_URLS.MAIN}/media/assets/folder?workspaceId=${workspaceId}&folderId=${folderId}&limit=${limit || 50}&page=${page || 1}`,

  // API
  API_KEYS: (workspaceId: string) => `${API_BASE_URLS.MAIN}/v1/api-keys/?workspaceId=${workspaceId}`,
  CREATE_API_KEYS: `${API_BASE_URLS.MAIN}/v1/api-keys/create`,
  UPDATE_DELETE_API_KEYS: (keyId: string) => `${API_BASE_URLS.MAIN}/v1/api-keys/${keyId}`,

  // PAYMENT
  ONE_TIME_PAYMENT: `${API_BASE_URLS.MAIN}/billing/payments/one-time`,
  REFUND_PAYMENT: `${API_BASE_URLS.MAIN}/billing/payments/refund`,

  // Visual Builder
  CREATE_PROJECTS: `${API_BASE_URLS.MAIN}/main/workplaces/projects`,
  GET_PROJECTS: (workspaceId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/projects/all/${workspaceId}`,
  DELETE_PROJECT: (projectId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/projects/${projectId}`,

  BREAKPOINT: (projectId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/projects/${projectId}/breakpoints`,

  GET_PAGE_DETAILS: (projectId: string, pageId: string, stageId: string) => `${API_BASE_URLS.MAIN}/main/workplaces/projects/${projectId}/stages/${stageId}/pages/${pageId}`,

  // APPS

  // CMS
  COLLECTION: `${API_BASE_URLS.MAIN}/apps/cms/collections`,
  GET_COLLECTIONS: (workspaceId: string) => `${API_BASE_URLS.MAIN}/apps/cms/collections?workspaceId=${workspaceId}`,
  GET_COLLECTION_BY_ID: (collectionId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/apps/cms/collections/${collectionId}?workspaceId=${workspaceId}`,
  UPDATE_COLLECTION: (collectionId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/apps/cms/collections/${collectionId}?workspaceId=${workspaceId}`,
  DELETE_COLLECTION: (collectionId: string, workspaceId: string) => `${API_BASE_URLS.MAIN}/apps/cms/collections/${collectionId}?workspaceId=${workspaceId}`,

  // WORLD CLOCK
  WORLD_CLOCK: `${API_BASE_URLS.MAIN}/apps/world-clock`,
  GET_WORLD_CLOCK: (workspaceId: string) => `${API_BASE_URLS.MAIN}/apps/world-clock/${workspaceId}`,
  DELETE_WORLD_CLOCK: (widgetId: string) => `${API_BASE_URLS.MAIN}/apps/world-clock/${widgetId}`,


  // WebHooks
  WORK_REQUEST_WEBHOOKS: (workspaceId: string, reqId: string) => `wss://n4zak5vsgl.execute-api.us-east-1.amazonaws.com/qa?connectionType=workRequest&workspaceId=${workspaceId}&reqId=${reqId}`,
};

// Create axios instance with default configuration (no baseURL since endpoints are full URLs)
export const apiClient = axios.create({
  headers: API_HEADERS,
  withCredentials: false,
  timeout: 30000,
});

// Add request interceptor to include Bearer token
apiClient.interceptors.request.use(
  (config) => {
    const token = Cookies.get('pepcut_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Clear token and workspace data from cookies
      Cookies.remove('pepcut_auth_token');
      Cookies.remove('pepcut_user');
      Cookies.remove('pepcut_selected_workspace');

      // Redirect to login page only if not already on the auth page
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }

    if (error.code === 'ERR_NETWORK') {
      console.error('Network error - possible CORS issue');
      error.message = 'Network error. Please check your connection or contact support.';
    }
    return Promise.reject(error);
  }
);

// TypeScript Interfaces
export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface GoogleAuthRequest {
  firstName: string;
  lastName: string;
  email: string;
  googleId: string;
  profileImage?: string;
}

export interface User {
  userId: string;
  _id?: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  createdAt: string;
  lastUpdated: string;
  lastLogin?: string;
  profileImage?: string;
  assetId?: string; // S3 asset ID for profile picture
  assetUrl?: string; // Full S3 URL for profile picture (priority)
  workspaceIds?: string[];
  workspaces?: string[]; // Array of workspace IDs from backend
  authProvider?: string; // 'google' or 'local'
  isGoogleAuth?: boolean;
  s3Url?: string; // Direct S3 URL for profile picture
  twoStepEnabled?: boolean; // 2-Step Verification status
  address?: string; // User address
  contactNumber?: string; // User contact number
  city?: string; // User city
  country?: string; // User country
  zipCode?: string; // User zip code
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface SuperAdmin {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage?: string;
  createdAt: string;
}

export interface Workspace {
  websites: any;
  s3Url: string | undefined;
  workspaceId: string;
  companyName: string;
  assetId: string;
  assetUrl: string;
  billingID: string;
  subscriptionId: string; // Added - API returns this
  billingDate: string;
  planID: string;
  superAdmins: SuperAdmin[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceGetRequest {
  workspaceId: string[];
}

export interface WorkspaceGetResponse {
  message: string;
  workspaces: Workspace[];
  count: number;
  requested: number;
}