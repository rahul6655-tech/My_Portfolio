export const ADMIN_TOKEN_KEY = 'pf_admin_token';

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

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  // Attach tab-scoped sessionStorage Bearer token for admin/auth routes
  const token = getAdminToken();
  if (token && (url.startsWith('/api/admin') || url === '/api/auth/me' || url === '/api/auth/logout')) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(url, {
      credentials: 'include',
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the backend server (port 5000). Check that npm start / nodemon is running.',
      0,
    );
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.details || null);
  }
  return data;
}

export const publicApi = {
  getPortfolio: () => request('/api/public/portfolio'),
  getProject: (id) => request(`/api/public/projects/${encodeURIComponent(id)}`),
  sendMessage: (payload) =>
    request('/api/public/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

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
  logout: () => request('/api/auth/logout', { method: 'POST' }),
};

export const adminApi = {
  getOverview: () => request('/api/admin/overview'),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: formData });
  },
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return request('/api/admin/upload-resume', { method: 'POST', body: formData });
  },
  deleteResume: () => request('/api/admin/resume', { method: 'DELETE' }),

  createSkill: (payload) => request('/api/admin/skills', { method: 'POST', body: JSON.stringify(payload) }),
  updateSkill: (id, payload) =>
    request(`/api/admin/skills/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSkill: (id) => request(`/api/admin/skills/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createProject: (payload) => request('/api/admin/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id, payload) =>
    request(`/api/admin/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProject: (id) => request(`/api/admin/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createExperience: (payload) =>
    request('/api/admin/experiences', { method: 'POST', body: JSON.stringify(payload) }),
  updateExperience: (id, payload) =>
    request(`/api/admin/experiences/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteExperience: (id) => request(`/api/admin/experiences/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createEducation: (payload) =>
    request('/api/admin/education', { method: 'POST', body: JSON.stringify(payload) }),
  updateEducation: (id, payload) =>
    request(`/api/admin/education/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEducation: (id) => request(`/api/admin/education/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  updateProfile: (payload) => request('/api/admin/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  markMessageRead: (id, read = true) =>
    request(`/api/admin/messages/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ read }),
    }),
  deleteMessage: (id) => request(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  changePassword: (payload) =>
    request('/api/admin/security/password', { method: 'POST', body: JSON.stringify(payload) }),
};
