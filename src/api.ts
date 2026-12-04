import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type OrderLine = { id: string; quantity: number };
export type OrderStatus = 'queued' | 'cooking' | 'ready';
export type Order = {
  id: number;
  status: OrderStatus;
  items: (OrderLine & { name: string; price: number })[];
  total: number;
  ahead: number;
  createdAt: number;
  startedAt: number | null;
  readyAt: number | null;
};

function getApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && Platform.OS === 'web') {
    const { origin, hostname, port } = window.location;
    return port === '8081' ? `http://${hostname}:8787` : origin;
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0]
    || (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
  return `http://${host}:8787`;
}

class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

let session: Promise<string> | undefined;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(getApiUrl() + '/api' + path, { ...init, signal: controller.signal });
    const result = await response.json();
    if (!response.ok) {
      throw new ApiError(response.status, result.message || 'Ошибка при обращении к серверу.');
    }
    return result;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error('Не удалось связаться с кухней. Попробуйте ещё раз.');
  } finally {
    clearTimeout(timer);
  }
}

function getSession() {
  const key = 'hrust/session/' + getApiUrl();
  session ??= (async () => {
    const saved = await AsyncStorage.getItem(key).catch(() => null);
    if (saved) return saved;
    const { token } = await request<{ token: string }>('/session', { method: 'POST' });
    await AsyncStorage.setItem(key, token).catch(() => {});
    return token;
  })().catch((error) => {
    session = undefined;
    throw error;
  });
  return session;
}

async function callOrders<T>(method: 'GET' | 'POST', body?: object): Promise<T> {
  const token = await getSession();
  const send = (identity: string) => request<T>('/orders', {
    method,
    headers: { Authorization: 'Bearer ' + identity, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  try {
    return await send(token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const active = session;
    if (await active === token && session === active) {
      session = AsyncStorage.removeItem('hrust/session/' + getApiUrl()).catch(() => {}).then(() => {
        session = undefined;
        return getSession();
      });
    }
    return send(await getSession());
  }
}

export const loadOrders = () => callOrders<Order[]>('GET');
export const placeOrder = (requestId: string, items: OrderLine[]) =>
  callOrders<Order>('POST', { requestId, items });
