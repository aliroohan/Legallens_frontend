import axios from 'axios';

/**
 * LegalLens API Client
 * - Proxied via Vite → http://localhost:5000/api
 * - Automatically attaches Bearer token from localStorage to headers
 * - Auto-redirects to /auth/signin on 401
 */
const apiClient = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request Interceptor: Attach Bearer Token ───────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const SESSION_ERROR_CODES = new Set([
  'UNAUTHORIZED',
  'INVALID_TOKEN',
  'SESSION_TERMINATED',
  'SESSION_INACTIVE',
]);

async function responseErrorCode(data: unknown): Promise<string | undefined> {
  if (!data) return undefined;
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text()) as { error?: { code?: string }; code?: string };
      return parsed.error?.code || parsed.code;
    } catch {
      return undefined;
    }
  }
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data) as { error?: { code?: string }; code?: string };
      return parsed.error?.code || parsed.code;
    } catch {
      return undefined;
    }
  }
  if (typeof data === 'object') {
    const body = data as { error?: { code?: string }; code?: string };
    return body.error?.code || body.code;
  }
  return undefined;
}

function endSession() {
  localStorage.removeItem('auth_token');
  document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
  const currentPath = window.location.pathname;
  if (!currentPath.startsWith('/auth')) {
    window.location.href = '/auth/signin';
  }
}

// ── Response Interceptor: Handle session expiry ────────────────
apiClient.interceptors.response.use(
  (response) => {
    const refreshed = response.headers?.['x-access-token'];
    if (typeof refreshed === 'string' && refreshed) {
      localStorage.setItem('auth_token', refreshed);
      document.cookie = `auth_token=${refreshed}; path=/; max-age=${8 * 3600}; SameSite=Lax`;
    }
    return response;
  },
  async (error) => {
    // Only a real session failure signs the user out. A storage 401 on a blob download must not.
    if (error.response?.status === 401) {
      const code = await responseErrorCode(error.response?.data);
      if (code && SESSION_ERROR_CODES.has(code)) {
        endSession();
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
