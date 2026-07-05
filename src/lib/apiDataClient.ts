import type { AppData, Branch, Category, Order, OrderStatus, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";
import { DataClientError, type CheckoutOrderInput, type CreateOrderInput, type DataClient } from "./dataClient";

const defaultTimeoutMs = 12_000;

function apiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
}

function endpoint(path: string) {
  return `${apiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = defaultTimeoutMs): Promise<T> {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(endpoint(path), {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      credentials: "include",
    });
    if (response.status === 401) throw new DataClientError("UNAUTHORIZED", "Unauthorized.", { status: response.status });
    if (response.status === 404) throw new DataClientError("NOT_FOUND", "Resource not found.", { status: response.status });
    if (response.status === 409) throw new DataClientError("DUPLICATE_ORDER", "Duplicate order request.", { status: response.status });
    if (response.status === 422 || response.status === 400) {
      const details = await response.json().catch(() => undefined);
      throw new DataClientError("VALIDATION_ERROR", "Request validation failed.", { status: response.status, details });
    }
    if (!response.ok) throw new DataClientError("API_UNAVAILABLE", `API request failed with ${response.status}.`, { status: response.status });
    if (response.status === 204) return undefined as T;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/csv") || contentType.includes("text/plain")) return await response.text() as T;
    return await response.json() as T;
  } catch (error) {
    if (error instanceof DataClientError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new DataClientError("NETWORK_TIMEOUT", "API request timed out.", { cause: error });
    }
    throw new DataClientError("API_UNAVAILABLE", "API is unavailable.", { cause: error });
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

function json(method: string, body?: unknown): RequestInit {
  return body === undefined ? { method } : { method, body: JSON.stringify(body) };
}

class ApiDataClient implements DataClient {
  mode = "api" as const;

  getSelectedBranchId() {
    return localStorage.getItem("vietorder-selected-branch-id");
  }

  setSelectedBranchId(branchId: string) {
    localStorage.setItem("vietorder-selected-branch-id", branchId);
  }

  async listBranches() {
    return request<Branch[]>("/api/branches");
  }

  async saveBranches(branches: Branch[]) {
    await request("/api/branches", json("PUT", branches));
  }

  async loadData(branchId: string) {
    return request<AppData>(`/api/data?branch=${encodeURIComponent(branchId)}`);
  }

  async saveData(branchId: string, data: AppData) {
    await request(`/api/data?branch=${encodeURIComponent(branchId)}`, json("PUT", data));
  }

  async pullData(branchId: string) {
    try {
      return await this.loadData(branchId);
    } catch (error) {
      if (error instanceof DataClientError && error.code === "NOT_FOUND") return null;
      throw error;
    }
  }

  async pushData(branchId: string, data: AppData) {
    await this.saveData(branchId, data);
  }

  async ensureBranchData(branchId: string, data: AppData) {
    const existing = await this.pullData(branchId);
    if (!existing) await this.pushData(branchId, data);
  }

  async login(input: { email: string; password: string; branchId?: string }) {
    return request<User | null>("/api/auth/login", json("POST", input));
  }

  async getSession() {
    const session = await request<{ userId: string | null }>("/api/auth/session");
    return session.userId;
  }

  async logout() {
    await request("/api/auth/logout", json("POST"));
  }

  async listProducts() {
    return request<Product[]>("/api/products");
  }

  async createProduct(input: Partial<Product> & Pick<Product, "categoryId" | "nameZh" | "price">) {
    return request<Product>("/api/products", json("POST", input));
  }

  async updateProduct(productId: string, input: Partial<Product>) {
    return request<Product>(`/api/products/${encodeURIComponent(productId)}`, json("PATCH", input));
  }

  async deleteProduct(productId: string) {
    await request(`/api/products/${encodeURIComponent(productId)}`, json("DELETE"));
  }

  async listCategories() {
    return request<Category[]>("/api/categories");
  }

  async createCategory(input: Partial<Category> & Pick<Category, "nameZh">) {
    return request<Category>("/api/categories", json("POST", input));
  }

  async updateCategory(categoryId: string, input: Partial<Category>) {
    return request<Category>(`/api/categories/${encodeURIComponent(categoryId)}`, json("PATCH", input));
  }

  async deleteCategory(categoryId: string) {
    await request(`/api/categories/${encodeURIComponent(categoryId)}`, json("DELETE"));
  }

  async listProductNoteOptions() {
    return request<ProductNoteOption[]>("/api/product-note-options");
  }

  async listProductNoteGroups() {
    return request<ProductNoteGroup[]>("/api/product-note-groups");
  }

  async createOrder(input: CreateOrderInput) {
    return request<Order>("/api/orders", json("POST", input));
  }

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId)}/status`, json("PATCH", { status }));
  }

  async checkoutOrder(orderId: string, input: CheckoutOrderInput) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId)}/checkout`, json("POST", input));
  }

  async cancelOrder(orderId: string, reason?: string) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, json("POST", { reason }));
  }

  async voidOrder(orderId: string, reason?: string) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId)}/void`, json("POST", { reason }));
  }

  async listOrders() {
    return request<Order[]>("/api/orders");
  }

  async getOrder(orderId: string) {
    return request<Order | null>(`/api/orders/${encodeURIComponent(orderId)}`);
  }

  async getKitchenOrders() {
    return request<Order[]>("/api/kitchen/orders");
  }

  async getDailyDashboard(input: { start: string; end?: string }) {
    return request(`/api/dashboard/daily?start=${encodeURIComponent(input.start)}&end=${encodeURIComponent(input.end || input.start)}`);
  }

  async getDailyReport(input: { start: string; end?: string }) {
    return request(`/api/reports/daily?start=${encodeURIComponent(input.start)}&end=${encodeURIComponent(input.end || input.start)}`);
  }

  async getProductSalesReport(input: { start: string; end?: string }) {
    return request(`/api/reports/products?start=${encodeURIComponent(input.start)}&end=${encodeURIComponent(input.end || input.start)}`);
  }

  async exportDailyReportCsv(input: { start: string; end?: string }) {
    return request<string>(`/api/reports/daily.csv?start=${encodeURIComponent(input.start)}&end=${encodeURIComponent(input.end || input.start)}`);
  }

  async exportProductsCsv(input: { start: string; end?: string }) {
    return request<string>(`/api/reports/products.csv?start=${encodeURIComponent(input.start)}&end=${encodeURIComponent(input.end || input.start)}`);
  }
}

export const apiDataClient = new ApiDataClient();
