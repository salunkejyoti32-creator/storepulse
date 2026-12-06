import axios from 'axios';
import type {
  AdminDashboardStats,
  OwnerDashboardPayload,
  OwnerOption,
  Store,
  User,
  UserDetailsPayload,
  UserRole,
} from '../types';

let inMemoryToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && inMemoryToken && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Array<{ message: string }> } | undefined;
    if (data?.message) return data.message;
    if (data?.errors && data.errors.length > 0) return data.errors[0].message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  async login(payload: { email: string; password: string }) {
    const res = await apiClient.post<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/login',
      payload
    );
    return res.data.data;
  },
  async register(payload: { name: string; email: string; password: string; address: string }) {
    const res = await apiClient.post<{ success: boolean; data: { token: string; user: User } }>(
      '/auth/register',
      payload
    );
    return res.data.data;
  },
  async logout() {
    await apiClient.post('/auth/logout');
  },
  async updatePassword(payload: { currentPassword: string; newPassword: string }) {
    const res = await apiClient.put<{ success: boolean; message: string }>(
      '/auth/password',
      payload
    );
    return res.data;
  },
};

export const adminApi = {
  async getDashboard() {
    const res = await apiClient.get<{ success: boolean; data: AdminDashboardStats }>('/admin/dashboard');
    return res.data.data;
  },
  async getUsers(params: Record<string, string>) {
    const res = await apiClient.get<{ success: boolean; data: { users: User[] } }>('/admin/users', {
      params,
    });
    return res.data.data.users;
  },
  async getUserDetails(userId: number) {
    const res = await apiClient.get<{ success: boolean; data: UserDetailsPayload }>(
      `/admin/users/${userId}`
    );
    return res.data.data;
  },
  async createUser(payload: {
    name: string;
    email: string;
    password: string;
    address: string;
    role: UserRole;
  }) {
    const res = await apiClient.post<{ success: boolean; message: string; data: { user: User } }>(
      '/admin/users',
      payload
    );
    return res.data.data.user;
  },
  async getStoreOwners() {
    const res = await apiClient.get<{ success: boolean; data: { owners: OwnerOption[] } }>(
      '/admin/store-owners'
    );
    return res.data.data.owners;
  },
  async getStores(params: Record<string, string>) {
    const res = await apiClient.get<{ success: boolean; data: { stores: Store[] } }>('/admin/stores', {
      params,
    });
    return res.data.data.stores;
  },
  async createStore(payload: {
    name: string;
    email: string;
    address: string;
    ownerId: number | null;
  }) {
    const res = await apiClient.post<{ success: boolean; message: string; data: { store: Store } }>(
      '/admin/stores',
      payload
    );
    return res.data.data.store;
  },
};

export const userApi = {
  async getStores(params: Record<string, string>) {
    const res = await apiClient.get<{ success: boolean; data: { stores: Store[] } }>('/user/stores', {
      params,
    });
    return res.data.data.stores;
  },
  async submitRating(payload: { storeId: number; rating: number }) {
    const res = await apiClient.post<{
      success: boolean;
      message: string;
      data: { action: 'created' | 'updated'; rating: number; overall_rating: number; total_ratings: number };
    }>('/user/ratings', payload);
    return res.data;
  },
  async updateRating(payload: { storeId: number; rating: number }) {
    const res = await apiClient.put<{
      success: boolean;
      message: string;
      data: { action: 'created' | 'updated'; rating: number; overall_rating: number; total_ratings: number };
    }>('/user/ratings', payload);
    return res.data;
  },
};

export const ownerApi = {
  async getDashboard(params: Record<string, string>) {
    const res = await apiClient.get<{ success: boolean; data: OwnerDashboardPayload }>(
      '/owner/dashboard',
      { params }
    );
    return res.data.data;
  },
};
