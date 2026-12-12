import { demoApi } from './demo';
import type { Car, Comment, Feed, Post, User, WorkItem } from './types';

const TOKEN_KEY = 'ippodrom_token';
const token = () => localStorage.getItem(TOKEN_KEY) || '';
export const logout = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('ippodrom_uid'); };

// Ключ зрителя для уникальных просмотров (сессия браузера).
const VIEWER_KEY = 'ippodrom_viewer';
const viewerKey = () => {
  let v = localStorage.getItem(VIEWER_KEY);
  if (!v) {
    v = 'v' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(VIEWER_KEY, v);
  }
  return v;
};

// Автономный демо-режим: если запрос к /api/* падает с сетевой ошибкой
// (сайт открыт на GitHub Pages без бэкенда), приложение переключается на моки.
let demoMode = sessionStorage.getItem('ippodrom_demo') === '1';
export const isDemo = () => demoMode;
const enableDemo = () => { demoMode = true; sessionStorage.setItem('ippodrom_demo', '1'); };

async function req(method: string, path: string, body?: any, headers: Record<string, string> = {}) {
  if (demoMode) return demoApi.call(method, path, body);
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: { 'content-type': 'application/json', 'x-viewer': viewerKey(), ...(token() ? { authorization: 'Bearer ' + token() } : {}), ...headers },
      body: body != null ? JSON.stringify(body) : undefined,
    });
  } catch {
    enableDemo();
    return demoApi.call(method, path, body);
  }
  // Статик-хостинг (GitHub Pages и т.п.) отвечает на /api/* страницей 404 (text/html).
  // Настоящий API всегда отвечает JSON, поэтому не-JSON-ошибку считаем сигналом «бэкенда нет».
  if (!res.ok && !(res.headers.get('content-type') || '').includes('json') && !demoMode) {
    enableDemo();
    return demoApi.call(method, path, body);
  }
  if (res.status === 401) window.dispatchEvent(new Event('need-auth'));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

// Эвристика автоподтяжки марки/модели по префиксу VIN.
// Реальные данные дилера подставит интеграция 1С.
const VIN_HINTS: Record<string, Partial<Car>> = {
  WBA: { make: 'BMW', model: 'X5', year: 2021, generation: 'G05', engine: '3.0d (249 л.с.)' },
  XTA: { make: 'Lada', model: 'Vesta SW Cross', year: 2019, generation: 'GAC', engine: '1.8 (122 л.с.)' },
  XW8: { make: 'Volkswagen', model: 'Tiguan', year: 2020, generation: 'II', engine: '2.0 TSI' },
  JTN: { make: 'Toyota', model: 'Camry', year: 2022, generation: 'XV70', engine: '2.5 (200 л.с.)' },
  Z94: { make: 'Kia', model: 'Rio X', year: 2021, engine: '1.6 (123 л.с.)' },
};

// Нормализация полей-массивов: любой источник (бэкенд/демо/старый localStorage) может вернуть JSON-строку.
const asArr = (v: any): any[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try { const r = JSON.parse(v); return Array.isArray(r) ? r : []; } catch { return []; }
  }
  return [];
};

export const api = {
  requestCode: (contact: string, password: string) => req('POST', '/api/auth/request-code', { contact, password }),

  verify: async (contact: string, code: string, password: string) => {
    const r = await req('POST', '/api/auth/verify', { contact, code, password });
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem('ippodrom_uid', String(r.user.id));
    return r;
  },

  me: () => req('GET', '/api/me'),
  updateMe: (patch: Partial<User>) => req('PATCH', '/api/me', patch),
  logout,

  cars: (scope: 'current' | 'former' = 'current') => req('GET', `/api/cars?scope=${scope}`),
  addCar: (data: any) => req('POST', '/api/cars', data),
  updateCar: (id: number, patch: any) => req('PATCH', `/api/cars/${id}`, patch),

  upload: async (files: File[]) => {
    if (demoMode) return demoApi.call('POST', '/api/uploads', { _files: files });
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token() },
      body: fd,
    });
    if (res.status === 401) window.dispatchEvent(new Event('need-auth'));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Ошибка загрузки');
    return data.urls as string[];
  },
  car: (id: number) => req('GET', `/api/cars/${id}`),
  carPosts: (id: number) => req('GET', `/api/cars/${id}/posts`),
  subscribe: (id: number) => req('POST', `/api/cars/${id}/subscribe`),

  catalog: (params: { q?: string; make?: string; sort?: string } = {}) => {
    const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    return req('GET', '/api/catalog' + (sp.toString() ? '?' + sp : ''));
  },
  makes: () => req('GET', '/api/catalog/makes'),

  posts: (feed: Feed = 'all', page = 1) => req('GET', `/api/posts?feed=${feed}&page=${page}`),
  post: async (id: number) => {
    const p: any = await req('GET', `/api/posts/${id}`);
    return { ...p, photos: asArr(p.photos), tags: asArr(p.tags), works: asArr(p.works), parts: asArr(p.parts), likes: p.likes ?? 0, commentsCount: p.commentsCount ?? 0, views: p.views ?? 0 };
  },
  createPost: (data: any) => req('POST', '/api/posts', data),
  updatePost: (id: number, patch: any) => req('PATCH', `/api/posts/${id}`, patch),
  publishPost: (id: number) => req('POST', `/api/posts/${id}/publish`),
  deletePost: (id: number) => req('DELETE', `/api/posts/${id}`),
  deleteComment: (id: number) => req('DELETE', `/api/comments/${id}`),
  like: (id: number) => req('POST', `/api/posts/${id}/like`),
  comments: async (id: number) => {
    const cs = await req('GET', `/api/posts/${id}/comments`);
    return Array.isArray(cs) ? cs : [];
  },
  addComment: (id: number, text: string, parentId?: number | null) => req('POST', `/api/posts/${id}/comments`, { text, parentId }),

  dealerSummary: () => req('GET', '/api/dealer/summary'),
  dealerClients: (q = '') => req('GET', '/api/dealer/clients' + (q ? `?q=${encodeURIComponent(q)}` : '')),
  dealerSetStatus: (id: number, dealerStatus: string) => req('PATCH', `/api/dealer/clients/${id}`, { dealerStatus }),

  // Тестовая эмуляция визита из 1С для своего авто.
  // Ключ x-api-key хранится только на сервере и с клиента не отправляется.
  simulate1c: (carId: number) => req('POST', '/api/admin/simulate-1c', { carId }),

  vinAutofill: (vin: string) => {
    const v = vin.trim().toUpperCase();
    const prefix = Object.keys(VIN_HINTS).find((p) => v.startsWith(p));
    return Promise.resolve(prefix ? VIN_HINTS[prefix] : null);
  },
};

export type { Car, Comment, Feed, Post, User, WorkItem };
