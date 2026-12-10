// Thin fetch wrapper for the Learning Pod API.
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const TOKEN_KEY = "lp_token";

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* storage unavailable */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ } },
};

export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

export async function apiRequest(path, { method = "GET", body, form, signal, raw } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(0, "We couldn't reach Learning Pod. Check your connection and try again.");
  }
  if (raw && res.ok) return res;
  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, data.message || "Something went wrong. Please try again.", data.fields);
  }
  return data;
}

export const api = {
  get: (p, o) => apiRequest(p, { ...o, method: "GET" }),
  post: (p, body, o) => apiRequest(p, { ...o, method: "POST", body }),
  patch: (p, body, o) => apiRequest(p, { ...o, method: "PATCH", body }),
  put: (p, body, o) => apiRequest(p, { ...o, method: "PUT", body }),
  del: (p, o) => apiRequest(p, { ...o, method: "DELETE" }),
  upload: (p, form, method = "POST") => apiRequest(p, { method, form }),
};

export function assetUrl(path) {
  if (!path) return null;
  return /^https?:/.test(path) ? path : `${API_URL}${path}`;
}

// Authenticated file download (files are not public URLs).
export async function downloadFile(path, fileName) {
  const res = await apiRequest(path, { raw: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function qs(params) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") s.set(k, v);
  const str = s.toString();
  return str ? `?${str}` : "";
}
