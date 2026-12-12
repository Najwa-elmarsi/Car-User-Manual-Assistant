import axios, { AxiosInstance } from 'axios';
import { Platform } from 'react-native';
import {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  ConversationSummary,
  Manual,
  Vehicle,
} from '../types';

/**
 * Resolves the default local Spring Boot backend URL depending on platform:
 * - Android Emulator maps host localhost to 10.0.2.2
 * - iOS Simulator / Web use localhost directly
 * - Physical phone via Expo Go: override via EXPO_PUBLIC_API_URL or SettingsScreen
 */
export function getDefaultApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080/api';
  }
  return 'http://localhost:8080/api';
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
  currentBaseUrl = normalized;
  apiClient.defaults.baseURL = normalized;
}

export function getApiBaseUrl(): string {
  return currentBaseUrl;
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
      return `Cannot reach backend server (${currentBaseUrl}). Check your network or API URL in Settings.`;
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
    const { data } = await apiClient.get<ConversationSummary[]>(`/conversations/vehicle/${vehicleId}`);
    return data;
  },
  getMessages: async (conversationId: number): Promise<ChatMessage[]> => {
    const { data } = await apiClient.get<ChatMessage[]>(`/conversations/${conversationId}/messages`);
    return data;
  },
  delete: async (conversationId: number): Promise<void> => {
    await apiClient.delete(`/conversations/${conversationId}`);
  },
};
