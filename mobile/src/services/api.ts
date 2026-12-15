import axios, { AxiosInstance } from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  ConversationSummary,
  Manual,
  Vehicle,
} from '../types';

const API_URL_STORAGE_KEY = '@car_manual_assistant/api_base_url';

/**
 * Extracts the PC LAN IP from Expo Go / Metro hostUri (e.g. "10.107.31.242:8081")
 * so physical iPhones and Android devices on Wi-Fi automatically reach the backend.
 */
export function getExpoHostIp(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost ??
    (Constants as unknown as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost;

  if (!hostUri || typeof hostUri !== 'string') {
    return null;
  }

  const host = hostUri.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }
  return host;
}

/**
 * Resolves the default Spring Boot backend URL for native mobile targets:
 * 1. Explicit EXPO_PUBLIC_API_URL from mobile/.env
 * 2. Auto-detected PC Wi-Fi IP from Expo Go Metro hostUri (physical iPhone / Android)
 * 3. Android Emulator fallback (10.0.2.2) or iOS Simulator fallback (localhost)
 */
export function getDefaultApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
  }

  const port = (process.env.EXPO_PUBLIC_API_PORT || '8080').trim();
  const expoHostIp = getExpoHostIp();
  if (expoHostIp) {
    return `http://${expoHostIp}:${port}/api`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${port}/api`;
  }
  return `http://localhost:${port}/api`;
}

let currentBaseUrl = getDefaultApiBaseUrl();

const apiClient: AxiosInstance = axios.create({
  baseURL: currentBaseUrl,
  timeout: 240000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setApiBaseUrl(url: string): void {
  const normalized = url.trim().replace(/\/+$/, '');
  if (!normalized) {
    return;
  }
  currentBaseUrl = normalized;
  apiClient.defaults.baseURL = normalized;
  AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized).catch(() => {
    // Non-fatal if storage is unavailable
  });
}

export async function resetApiBaseUrl(): Promise<string> {
  const fallback = getDefaultApiBaseUrl();
  currentBaseUrl = fallback;
  apiClient.defaults.baseURL = fallback;
  try {
    await AsyncStorage.removeItem(API_URL_STORAGE_KEY);
  } catch {
    // Non-fatal
  }
  return fallback;
}

export async function loadSavedApiBaseUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && saved.trim()) {
      const normalized = saved.trim().replace(/\/+$/, '');
      // On physical phones via Expo Go, never stay stuck on localhost/10.0.2.2 if a LAN IP is detected
      const expoHostIp = getExpoHostIp();
      const isLoopbackSaved =
        normalized.includes('://localhost:') ||
        normalized.includes('://127.0.0.1:') ||
        (Platform.OS === 'ios' && normalized.includes('://10.0.2.2:'));
      if (!(expoHostIp && isLoopbackSaved)) {
        currentBaseUrl = normalized;
        apiClient.defaults.baseURL = normalized;
      }
    }
  } catch {
    // Keep default URL on read error
  }
  return currentBaseUrl;
}

export function getApiBaseUrl(): string {
  return currentBaseUrl;
}

export interface ConnectionCheckResult {
  ok: boolean;
  latencyMs: number;
  vehicleCount?: number;
  error?: string;
}

export async function checkBackendConnection(overrideUrl?: string): Promise<ConnectionCheckResult> {
  const targetUrl = (overrideUrl ?? currentBaseUrl).trim().replace(/\/+$/, '');
  const startedAt = Date.now();
  try {
    const { data } = await axios.get<Vehicle[]>(`${targetUrl}/vehicles`, {
      timeout: 8000,
      headers: { 'Content-Type': 'application/json' },
    });
    return {
      ok: true,
      latencyMs: Date.now() - startedAt,
      vehicleCount: Array.isArray(data) ? data.length : 0,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: extractApiErrorMessage(err),
    };
  }
}

export function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; details?: string[] }
      | undefined;
    const details = Array.isArray(data?.details)
      ? data.details.filter((d): d is string => Boolean(d && d.trim()))
      : [];
    if (details.length > 0) {
      return data?.message ? `${data.message}: ${details.join(' · ')}` : details.join(' · ');
    }
    if (data?.message) {
      return data.message;
    }
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. The AI assistant is taking longer than expected.';
    }
    if (!error.response) {
      return `Cannot reach backend server (${currentBaseUrl}). Check your Wi-Fi or API URL in Settings.`;
    }
    return `Server returned HTTP ${error.response.status}.`;
  }
  return 'An unexpected error occurred.';
}

export const vehicleApi = {
  getAll: async (): Promise<Vehicle[]> => {
    const { data } = await apiClient.get<Vehicle[]>('/vehicles');
    return data;
  },
  getById: async (id: number): Promise<Vehicle> => {
    const { data } = await apiClient.get<Vehicle>(`/vehicles/${id}`);
    return data;
  },
};

export const manualApi = {
  getAll: async (): Promise<Manual[]> => {
    const { data } = await apiClient.get<Manual[]>('/manuals');
    return data;
  },
  getByVehicle: async (vehicleId: number): Promise<Manual[]> => {
    const { data } = await apiClient.get<Manual[]>(`/manuals/vehicle/${vehicleId}`);
    return data;
  },
};

export const chatApi = {
  ask: async (payload: ChatRequest): Promise<ChatResponse> => {
    const { data } = await apiClient.post<ChatResponse>('/chat/ask', payload);
    return data;
  },
};

export const conversationApi = {
  getAll: async (): Promise<ConversationSummary[]> => {
    const { data } = await apiClient.get<ConversationSummary[]>('/conversations');
    return data;
  },
  getByVehicle: async (vehicleId: number): Promise<ConversationSummary[]> => {
    const { data } = await apiClient.get<ConversationSummary[]>(
      `/conversations/vehicle/${vehicleId}`
    );
    return data;
  },
  getMessages: async (conversationId: number): Promise<ChatMessage[]> => {
    const { data } = await apiClient.get<ChatMessage[]>(
      `/conversations/${conversationId}/messages`
    );
    return data;
  },
  delete: async (conversationId: number): Promise<void> => {
    await apiClient.delete(`/conversations/${conversationId}`);
  },
};
