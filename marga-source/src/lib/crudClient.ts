/**
 * MARGA Full-Stack CRUD Client
 * Exercise 8: Communicates with Express.js + Mongoose REST API on Port 5000
 * (Configurable via VITE_EXPRESS_API_URL, with resilient fallback to ports 8000/4000)
 */

const EXPRESS_BASE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env["VITE_EXPRESS_API_URL"]) ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

const FALLBACK_PORTS = ["8000", "4000"];

/**
 * Normalizes Mongoose document to ensure consistent id handling
 */
function normalizeRoute(item: any) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    id: item._id ? String(item._id) : String(item.id || ""),
  };
}

async function requestExpress(endpoint: string, options?: RequestInit): Promise<Response> {
  // 1. Primary: Express.js Backend (port 5000)
  const primaryUrl = `${EXPRESS_BASE_URL}${endpoint}`;
  try {
    const res = await fetch(primaryUrl, options);
    if (res.ok) {
      return res;
    }
    // If Express returned an explicit 4xx or 5xx, parse error if possible
    if (res.status >= 400 && res.status < 500) {
      return res;
    }
  } catch {
    // Port 5000 offline, try fallback ports
  }

  // 2. Resilient Fallbacks (FastAPI port 8000, JSON server port 4000)
  let lastError: Error | null = null;
  for (const port of FALLBACK_PORTS) {
    const fallbackUrl = `http://localhost:${port}${endpoint.startsWith("/routes") ? endpoint : `/api${endpoint}`}`;
    try {
      const res = await fetch(fallbackUrl, options);
      if (res.ok) return res;
    } catch (err: any) {
      lastError = err;
    }
  }

  throw lastError || new Error(`Express API server (${EXPRESS_BASE_URL}) is offline. Please start it on port 5000.`);
}

export interface RouteFilterParams {
  mode?: string;
  origin?: string;
  destination?: string;
  trafficLevel?: string;
  q?: string;
}

export const crudApi = {
  // =========================================================================
  // Routes CRUD (Express.js + Mongoose on Port 5000)
  // =========================================================================

  async getRoutes(params?: RouteFilterParams): Promise<any[]> {
    let queryStr = "";
    if (params) {
      const searchParams = new URLSearchParams();
      if (params.mode) searchParams.append("mode", params.mode);
      if (params.origin) searchParams.append("origin", params.origin);
      if (params.destination) searchParams.append("destination", params.destination);
      if (params.trafficLevel) searchParams.append("trafficLevel", params.trafficLevel);
      if (params.q) searchParams.append("q", params.q);
      const str = searchParams.toString();
      if (str) queryStr = `?${str}`;
    }

    const res = await requestExpress(`/routes${queryStr}`);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to fetch routes (HTTP ${res.status})`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data.map(normalizeRoute) : [];
  },

  async getRouteById(id: string | number): Promise<any> {
    const res = await requestExpress(`/routes/${id}`);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Route not found (HTTP ${res.status})`);
    }
    const data = await res.json();
    return normalizeRoute(data);
  },

  async createRoute(data: any): Promise<any> {
    const res = await requestExpress("/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to create route (HTTP ${res.status})`);
    }
    const created = await res.json();
    return normalizeRoute(created);
  },

  async updateRoute(id: string | number, data: any): Promise<any> {
    const res = await requestExpress(`/routes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to update route (HTTP ${res.status})`);
    }
    const updated = await res.json();
    return normalizeRoute(updated);
  },

  async deleteRoute(id: string | number): Promise<{ success: boolean; message: string }> {
    const res = await requestExpress(`/routes/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Failed to delete route (HTTP ${res.status})`);
    }
    return res.json();
  },

  // =========================================================================
  // Journeys CRUD (Compatibility)
  // =========================================================================

  async getJourneys(): Promise<any[]> {
    const res = await requestExpress("/journeys");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },

  async createJourney(data: any): Promise<any> {
    const res = await requestExpress("/journeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },

  async updateJourney(id: string | number, data: any): Promise<any> {
    const res = await requestExpress(`/journeys/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },

  async deleteJourney(id: string | number): Promise<void> {
    const res = await requestExpress(`/journeys/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  },
};
