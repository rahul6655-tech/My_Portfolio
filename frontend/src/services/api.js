const API_BASE_URL = import.meta.env.VITE_API_URL || '';
const DEFAULT_TIMEOUT_MS = 12000;
const UPLOAD_TIMEOUT_MS = 30000;

const ADMIN_TOKEN_KEY = 'pf_admin_token';

export function getAdminToken() {
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {}
}

export function clearAdminToken() {
  try {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {}
}

export function generateIdempotencyKey(prefix = 'req') {
  try {
    if (crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
  } catch {}
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(url, options = {}) {
  const { timeoutMs, idempotencyKey, ...fetchOptions } = options;
  const isFormData = fetchOptions.body instanceof FormData;

  const headers = isFormData
    ? { ...(fetchOptions.headers || {}) }
    : { 'Content-Type': 'application/json', ...(fetchOptions.headers || {}) };

  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  const token = getAdminToken();
  if (
    token &&
    (url.startsWith('/api/admin') ||
      url === '/api/auth/me' ||
      url === '/api/auth/logout')
  ) {
    headers.Authorization = `Bearer ${token}`;
  }

  const effectiveTimeout = timeoutMs || (isFormData ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), effectiveTimeout);

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${url}`, {
      credentials: 'include',
      ...fetchOptions,
      headers,
      signal: fetchOptions.signal || controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out. Please check your connection and try again.', 408);
    }
    throw new ApiError(
      'Cannot reach the backend server. Please check your backend connection.',
      0,
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data?.details || null,
    );
  }

  return data;
}

// Public APIs
export const publicApi = {
  getPortfolio: () => request('/api/public/portfolio'),

  getProjects: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/public/projects${suffix}`);
  },

  getProject: (id) =>
    request(`/api/public/projects/${encodeURIComponent(id)}`),

  sendMessage: (payload, idempotencyKey) =>
    request('/api/public/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
};

// Authentication APIs
export const authApi = {
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resendOtp: (tempToken) =>
    request('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ tempToken }),
    }),

  verify2fa: (payload) =>
    request('/api/auth/verify-2fa', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request('/api/auth/me'),

  logout: () =>
    request('/api/auth/logout', {
      method: 'POST',
    }),
};

// Admin APIs
export const adminApi = {
  getOverview: () => request('/api/admin/overview'),

  getMetrics: () => request('/api/admin/metrics'),

  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/admin/upload', {
      method: 'POST',
      body: formData,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    });
  },

  uploadResume: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return request('/api/admin/upload-resume', {
      method: 'POST',
      body: formData,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    });
  },

  deleteResume: () =>
    request('/api/admin/resume', {
      method: 'DELETE',
    }),

  createSkill: (payload) =>
    request('/api/admin/skills', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey('skill'),
    }),

  updateSkill: (id, payload) =>
    request(`/api/admin/skills/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteSkill: (id) =>
    request(`/api/admin/skills/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createProject: (payload) =>
    request('/api/admin/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey('project'),
    }),

  updateProject: (id, payload) =>
    request(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteProject: (id) =>
    request(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createExperience: (payload) =>
    request('/api/admin/experiences', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey('exp'),
    }),

  updateExperience: (id, payload) =>
    request(`/api/admin/experiences/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteExperience: (id) =>
    request(`/api/admin/experiences/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createEducation: (payload) =>
    request('/api/admin/education', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey: generateIdempotencyKey('edu'),
    }),

  updateEducation: (id, payload) =>
    request(`/api/admin/education/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEducation: (id) =>
    request(`/api/admin/education/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateProfile: (payload) =>
    request('/api/admin/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  markMessageRead: (id, read = true) =>
    request(`/api/admin/messages/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ read }),
    }),

  deleteMessage: (id) =>
    request(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  changePassword: (payload) =>
    request('/api/admin/security/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
