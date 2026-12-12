// Автономный демо-режим: приложение работает без бэкенда (например, на GitHub Pages).
// Данные держим в localStorage; blob/data-фото при сохранении заменяются на эмодзи.
import type { Comment, Post } from './types';

const LS = 'ippodrom_demo_db';
const DAY = 864e5;

// --- Встроенные SVG-фото (data-URL): работают офлайн, извне ничего не грузится ---
const PALETTES = [
  ['#0f172a', '#1e293b', '#334155'],
  ['#1a1033', '#2e1a47', '#4c1d95'],
  ['#0c1a12', '#143d24', '#166534'],
  ['#0f1b2d', '#1e3a5f', '#0c4a6e'],
  ['#2d0f0f', '#6b2411', '#9a3412'],
];
const THEME_EMOJI: [RegExp, string][] = [
  [/service|то\d|визит/i, '🔧'],
  [/wheel|зим|шин/i, '🛞'],
  [/tuning|тюн/i, '⚙️'],
  [/promo|акци|дилер/i, '🎉'],
  [/purchas|покуп/i, '🛒'],
];
const CAR_EMOJI = ['🚗', '🚙', '🏎️', '🚘', '🚕'];

function hashStr(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function demoPhoto(seed: string, label?: string): string {
  const h = hashStr(seed || 'car');
  const p = PALETTES[h % PALETTES.length];
  const th = THEME_EMOJI.find(([re]) => re.test(seed));
  const emoji = th ? th[1] : CAR_EMOJI[h % CAR_EMOJI.length];
  const rot = ((h >> 3) % 21) - 10;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="338" viewBox="0 0 600 338">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    `<stop offset="0" stop-color="${p[0]}"/><stop offset="0.55" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/>` +
    '</linearGradient></defs>' +
    '<rect width="600" height="338" fill="url(#g)"/>' +
    `<circle cx="${80 + (h % 90)}" cy="60" r="130" fill="#ffffff" opacity="0.05"/>` +
    `<circle cx="${480 - (h % 70)}" cy="300" r="110" fill="#ffffff" opacity="0.04"/>` +
    `<text x="300" y="178" font-size="104" text-anchor="middle" transform="rotate(${rot} 300 169)">${emoji}</text>` +
    (label ? `<text x="300" y="312" font-size="17" fill="#8fa0b3" text-anchor="middle" font-family="Arial, sans-serif" letter-spacing="3">${esc(label.toUpperCase())}</text>` : '') +
    '</svg>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
export const demoCarPhoto = (make: string, model: string) => demoPhoto(`${make}${model}`, `${make} ${model}`);
export const PHOTO = (s: string) => demoPhoto(s);

const iso = (d: number) => new Date(d).toISOString();

let db: any = null;

function carRating(carId: number) {
  const posts = db.posts.filter((p: any) => p.carId === carId && p.status === 'published');
  const ids = posts.map((p: any) => p.id);
  const likes = db.likes.filter((l: any) => ids.includes(l.postId)).length;
  const comments = db.comments.filter((c: any) => ids.includes(c.postId)).length;
  const subs = db.subs.filter((s: any) => s.carId === carId).length;
  const since = Date.now() - 180 * DAY;
  const months = new Set(posts.filter((p: any) => new Date(p.publishedAt).getTime() > since).map((p: any) => p.publishedAt.slice(0, 7)));
  const raw = 0.5 + likes * 0.05 + comments * 0.08 + subs * 0.25 + Math.min(months.size, 5) * 0.4;
  const lastPostAt = posts.reduce((m: any, p: any) => (!m || p.publishedAt > m ? p.publishedAt : m), null);
  return { rating: Math.min(5, Math.round(raw * 10) / 10), postsCount: posts.length, likes, comments, subs, lastPostAt };
}

function normArr(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try { const r = JSON.parse(v); return Array.isArray(r) ? r : []; } catch { return []; }
  }
  return [];
}

function enrich(p: any, uid: number) {
  return {
    ...p,
    photos: normArr(p.photos),
    tags: normArr(p.tags),
    works: normArr(p.works),
    parts: normArr(p.parts),
    likes: db.likes.filter((l: any) => l.postId === p.id).length,
    liked: db.likes.some((l: any) => l.postId === p.id && l.userId === uid),
    commentsCount: db.comments.filter((c: any) => c.postId === p.id).length,
    carSubs: p.carId ? db.subs.filter((s: any) => s.carId === p.carId).length : 0,
    carSubscribed: p.carId ? db.subs.some((s: any) => s.carId === p.carId && s.userId === uid) : false,
    car: p.carId ? db.cars.find((c: any) => c.id === p.carId) || null : null,
    author: db.users.find((u: any) => u.id === p.authorId) || null,
  };
}

function seedDemo() {
  const now = Date.now();
  const users = [
    { id: 1, name: 'Артём Павлович', phone: '+79001234567', email: 'mihail@demo.ru', avatarUrl: '🧔', dealerStatus: 'vip', role: 'admin' },
    { id: 2, name: 'Илья Ким', phone: '+79005557777', email: null, avatarUrl: '🙂', dealerStatus: 'none', role: 'user' },
    { id: 3, name: 'Анна Орлова', phone: null, email: 'anna@demo.ru', avatarUrl: '👩‍🦰', dealerStatus: 'client', role: 'user' },
    { id: 4, name: 'Пётр Ветров', phone: null, email: 'petr@demo.ru', avatarUrl: '👨‍💻', dealerStatus: 'vip', role: 'user' },
  ];
  const cars = [
    { id: 1, ownerId: 1, vin: 'WBA00000000000001', make: 'BMW', model: 'X5', year: 2021, generation: 'G05', engine: '3.0d (249 л.с.)', photoUrl: demoCarPhoto('BMW', 'X5'), status: 'current', mileage: 45200, lastServiceAt: iso(now - 3 * DAY), isPublic: true },
    { id: 2, ownerId: 2, vin: 'JTN00000000000002', make: 'Toyota', model: 'Camry', year: 2022, generation: 'XV70', engine: '2.5 (200 л.с.)', photoUrl: demoCarPhoto('Toyota', 'Camry'), status: 'current', mileage: 18700, lastServiceAt: iso(now - 5 * DAY), isPublic: true },
    { id: 3, ownerId: 3, vin: 'XTA00000000000003', make: 'Lada', model: 'Vesta SW Cross', year: 2019, generation: 'GAC', engine: '1.8 (122 л.с.)', photoUrl: demoCarPhoto('Lada', 'Vesta SW Cross'), status: 'current', mileage: 98400, lastServiceAt: iso(now - 40 * DAY), isPublic: true },
    { id: 4, ownerId: 4, vin: 'TMB00000000000004', make: 'Skoda', model: 'Octavia', year: 2021, generation: 'IV', engine: '1.4 TSI', photoUrl: demoCarPhoto('Skoda', 'Octavia'), status: 'current', mileage: 62300, lastServiceAt: iso(now - 70 * DAY), isPublic: true },
  ];
  const posts = [
    { id: 1, carId: 1, authorId: 1, status: 'published', category: 'service', isPromo: false, title: 'ТО-4 у дилера: 45 000 км без сюрпризов', text: 'Проехал 45 тысяч — плановое ТО у дилера. Масло, фильтры, диагностика подвески. Пробег скинули в учётку 1С автоматически, черновик пришёл в приложение.', photos: [PHOTO('ippodrom-x5-service')], tags: ['bmw', 'то4'], mileage: 45200, hideCosts: false, works: [{ name: 'Замена масла ДВС', cost: 8900 }, { name: 'Замена салонного фильтра', cost: 2400 }], parts: [{ name: 'Масляный фильтр', cost: 1200 }], totalCost: 12500, orderNumber: 'ЗН-2026-1180', visitDate: iso(now - 3 * DAY), views: 87, publishedAt: iso(now - 3 * DAY), createdAt: iso(now - 3 * DAY) },
    { id: 2, carId: 1, authorId: 1, status: 'published', category: 'purchases', isPromo: false, title: 'Переобулся: зимние шипы вместо летних', text: 'Купил комплект шипованных шин с установкой у дилера. Отдал 44 000 за всё. Кладовка и балансировка в подарок.', photos: [PHOTO('ippodrom-x5-wheels')], tags: ['bmw', 'зима'], mileage: 44100, hideCosts: false, works: [{ name: 'Шиномонтаж + балансировка', cost: 4000 }], parts: [{ name: 'Комплект шин 235/55 R19', cost: 40000 }], totalCost: 44000, orderNumber: null, visitDate: iso(now - 9 * DAY), views: 31, publishedAt: iso(now - 9 * DAY), createdAt: iso(now - 9 * DAY) },
    { id: 3, carId: 2, authorId: 2, status: 'published', category: 'service', isPromo: false, title: 'Первое ТО Camry: 15 000 км', text: 'Масло и фильтры, всё по регламенту. Дилер принял без очереди, скидка за сервисную книжку в цене.', photos: [PHOTO('ippodrom-camry-service')], tags: ['toyota', 'то1'], mileage: 15400, hideCosts: true, works: [{ name: 'Замена масла ДВС', cost: 6200 }, { name: 'Диагностика', cost: 1500 }], parts: [{ name: 'Фильтр масляный', cost: 900 }], totalCost: 8600, orderNumber: 'ЗН-2026-1176', visitDate: iso(now - 5 * DAY), views: 44, publishedAt: iso(now - 5 * DAY), createdAt: iso(now - 5 * DAY) },
    { id: 4, carId: 3, authorId: 3, status: 'published', category: 'tuning', isPromo: false, title: 'Дворники-щётки и брызговики к зиме', text: 'Мелкий тюнинг своими руками: бескаркасные дворники, передние брызговики. Заодно обработал замки силиконом.', photos: [PHOTO('ippodrom-vesta-tuning')], tags: ['vesta', 'зима'], mileage: 98200, hideCosts: false, works: [{ name: 'Установка дворников', cost: 500 }], parts: [{ name: 'Дворники бескаркасные', cost: 2100 }, { name: 'Брызговики', cost: 1400 }], totalCost: 4000, orderNumber: null, visitDate: iso(now - 2 * DAY), views: 12, publishedAt: iso(now - 2 * DAY), createdAt: iso(now - 2 * DAY) },
    { id: 5, carId: 1, authorId: 1, status: 'draft_1c', category: 'service', isPromo: false, title: 'Визит на сервис 11.12.2026', text: '', photos: [], tags: [], mileage: 46800, hideCosts: false, works: [{ name: 'Замена тормозных колодок (перед)', cost: 9800 }, { name: 'Диагностика подвески', cost: 2200 }], parts: [{ name: 'Тормозные колодки', cost: 4100 }], totalCost: 16100, orderNumber: 'ЗН-2026-1204', visitDate: iso(now - 1 * DAY), views: 0, publishedAt: null, createdAt: iso(now - 1 * DAY) },
    { id: 6, carId: null, authorId: 1, status: 'published', category: 'other', isPromo: true, title: 'Акция дилера: бесплатная диагностика подвески до конца декабря', text: 'Приезжайте на бесплатную диагностику ходовой — запишем по звонку или в чате. Действует для всех клиентов дилерского центра.', photos: [PHOTO('ippodrom-promo-dec')], tags: ['акция'], mileage: null, hideCosts: false, works: [], parts: [], totalCost: null, orderNumber: null, visitDate: null, views: 53, publishedAt: iso(now - 1 * DAY), createdAt: iso(now - 1 * DAY) },
  ];
  const likes = [
    { id: 1, postId: 1, userId: 2 }, { id: 2, postId: 1, userId: 3 }, { id: 3, postId: 2, userId: 2 },
    { id: 4, postId: 3, userId: 1 }, { id: 5, postId: 3, userId: 4 }, { id: 6, postId: 6, userId: 2 }, { id: 7, postId: 6, userId: 3 },
  ];
  const comments = [
    { id: 1, postId: 1, authorId: 2, parentId: null, text: 'А масло какое льёте?', createdAt: iso(now - 2 * DAY) },
    { id: 2, postId: 1, authorId: 1, parentId: 1, text: 'LL-04, 5W-30 — как по допуску.', createdAt: iso(now - 2 * DAY) },
    { id: 3, postId: 1, authorId: 3, parentId: null, text: 'У меня такой же X5, подтверждаю: никаких сюрпризов.', createdAt: iso(now - 2 * DAY) },
    { id: 4, postId: 1, authorId: 4, parentId: null, text: 'Подписался на машину, жду продолжения БЖ.', createdAt: iso(now - 1 * DAY) },
    { id: 5, postId: 3, authorId: 1, parentId: null, text: 'Поздравляю с первым ТО!', createdAt: iso(now - 4 * DAY) },
  ];
  const subs = [{ id: 1, carId: 1, userId: 2 }, { id: 2, carId: 1, userId: 4 }];
  db = { seq: 100, users, cars, posts, likes, comments, subs };
  save();
}

// SVG data-URL сохраняем (они маленькие); blob и обычные data-фото при сохранении — эмодзи.
const sanitize = (v: any): any => {
  if (typeof v === 'string') return /^(blob:)/.test(v) || (/^data:/.test(v) && !v.startsWith('data:image/svg')) ? '🚗' : v;
  if (Array.isArray(v)) return v.map(sanitize);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sanitize(x)]));
  return v;
};
// Миграция старых данных: '/uploads/…' и blob не живут офлайн — заменяем на встроенные заглушки.
const revive = (v: any): any => {
  if (typeof v === 'string') {
    if (v.startsWith('/uploads/')) return demoPhoto('legacy' + hashStr(v));
    if (v.startsWith('blob:')) return '🚗';
    return v;
  }
  if (Array.isArray(v)) return v.map(revive);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
  return v;
};
function save() { try { localStorage.setItem(LS, JSON.stringify(sanitize(db))); } catch {} }
function load() {
  if (db) return;
  try { db = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { db = null; }
  if (db && db.users) db = revive(db);
  if (!db || !db.users) seedDemo();
  const admin = db.users.find((u: any) => u.id === 1);
  if (admin && admin.name === 'Михаил Соколов') admin.name = 'Артём Павлович'; // дефолтное имя демо-аккаунта
}
function nextId() { return ++db.seq; }
const findUser = () => db.users.find((u: any) => u.id === Number(localStorage.getItem('ippodrom_uid') || 0));

export const demoApi: Record<string, (method: string, path: string, body: any) => Promise<any>> = {
  call(method: string, path: string, body: any): Promise<any> {
    load();
    const [, apiPath] = path.split('/api');
    const clean = apiPath.split('?')[0];
    const qs = new URLSearchParams(apiPath.split('?')[1] || '');
    const me = findUser();
    const needAuth = () => { if (!me) throw new Error('Требуется вход'); return me; };

    if (method === 'POST' && clean === '/auth/request-code') {
      if ((body?.password || '') !== 'Ravage') throw new Error('Неверный пароль доступа');
      return Promise.resolve({ ok: true, devCode: '1234' });
    }
    if (method === 'POST' && clean === '/auth/verify') {
      if ((body?.password || '') !== 'Ravage') throw new Error('Неверный пароль доступа');
      const admin = db.users.find((u: any) => u.id === 1);
      localStorage.setItem('ippodrom_uid', String(admin.id));
      return Promise.resolve({ token: 'demo-token', user: { ...admin } });
    }
    if (method === 'GET' && clean === '/me') return Promise.resolve(me || { ...db.users[0] });
    if (method === 'PATCH' && clean === '/me') { const u = needAuth(); Object.assign(u, body); save(); return Promise.resolve({ ...u }); }

    if (method === 'GET' && clean === '/cars') {
      const u = needAuth();
      const scope = qs.get('scope') === 'former' ? 'former' : 'current';
      const res = db.cars.filter((c: any) => c.ownerId === u.id && c.status === scope).reverse().map((c: any) => {
        const drafts = db.posts.filter((p: any) => p.carId === c.id && p.status === 'draft_1c');
        return { ...c, drafts: drafts.length, draftPosts: drafts.map((d: any) => ({ id: d.id, title: d.title, orderNumber: d.orderNumber, mileage: d.mileage, visitDate: d.visitDate })) };
      });
      return Promise.resolve(res);
    }
    if (method === 'POST' && clean === '/cars') {
      const u = needAuth();
      const vin = (body?.vin || '').trim().toUpperCase() || null;
      if (vin && db.cars.some((c: any) => c.vin === vin)) throw new Error('Авто с этим VIN уже добавлено');
      const car = { id: nextId(), ownerId: u.id, vin, make: body.make, model: body.model, year: Number(body.year), generation: body.generation || null, engine: body.engine || null, photoUrl: body.photoUrl || null, status: 'current', mileage: 0, lastServiceAt: null, isPublic: true };
      db.cars.push(car); save();
      return Promise.resolve({ ...car });
    }
    if (method === 'GET' && clean.startsWith('/cars/')) {
      const seg = clean.split('/');
      const car = db.cars.find((c: any) => c.id === Number(seg[2]));
      if (!car) return Promise.reject(new Error('not found'));
      if (seg[3] === 'posts') {
        return Promise.all(db.posts.filter((p: any) => p.carId === car.id && p.status === 'published').sort((a: any, b: any) => b.publishedAt.localeCompare(a.publishedAt)).map((p: any) => enrich(p, me?.id || 0)));
      }
      if (seg[3] === 'subscribe') { /* подписка обрабатывается отдельной веткой ниже */ }
      const st = carRating(car.id);
      const subscribed = me ? db.subs.some((s: any) => s.carId === car.id && s.userId === me.id) : false;
      return Promise.resolve({ ...car, vin: car.ownerId === me?.id ? car.vin : null, drafts: car.ownerId === me?.id ? db.posts.filter((p: any) => p.carId === car.id && p.status === 'draft_1c').length : 0, ...st, subscribed });
    }
    if (method === 'PATCH' && clean.startsWith('/cars/')) {
      const u = needAuth();
      const car = db.cars.find((c: any) => c.id === Number(clean.split('/')[2]));
      if (!car || car.ownerId !== u.id) return Promise.reject(new Error('not your car'));
      if (body.mileage != null) car.mileage = Number(body.mileage);
      if (body.status) car.status = body.status;
      if (body.photoUrl != null) car.photoUrl = body.photoUrl;
      save();
      return Promise.resolve({ ...car });
    }
    if (method === 'POST' && clean.endsWith('/subscribe')) {
      const u = needAuth();
      const carId = Number(clean.split('/')[2]);
      const car = db.cars.find((c: any) => c.id === carId);
      if (!car) return Promise.reject(new Error('not found'));
      if (car.ownerId === u.id) throw new Error('Нельзя подписаться на своё авто');
      const i = db.subs.findIndex((s: any) => s.carId === carId && s.userId === u.id);
      if (i >= 0) db.subs.splice(i, 1); else db.subs.push({ id: nextId(), carId, userId: u.id });
      save();
      return Promise.resolve({ subscribed: i < 0, subs: db.subs.filter((s: any) => s.carId === carId).length });
    }

    if (method === 'GET' && clean === '/catalog') {
      const make = qs.get('make') || '';
      const q = (qs.get('q') || '').toLowerCase();
      const sort = qs.get('sort') || 'rating';
      const list = db.cars.filter((c: any) => c.isPublic).map((c: any) => ({ ...c, vin: null, owner: db.users.find((u: any) => u.id === c.ownerId) ? { id: c.ownerId, name: db.users.find((u: any) => u.id === c.ownerId).name } : null, ...carRating(c.id) }));
      const filtered = list.filter((c: any) => (!make || c.make === make) && (!q || (c.make + ' ' + c.model).toLowerCase().includes(q)));
      filtered.sort((a: any, b: any) => (sort === 'fresh' ? String(b.lastPostAt || '').localeCompare(String(a.lastPostAt || '')) : b.rating - a.rating));
      filtered.forEach((c: any, i: number) => { c.rank = i + 1; });
      return Promise.resolve(filtered);
    }
    if (method === 'GET' && clean === '/catalog/makes') return Promise.resolve([...new Set(db.cars.map((c: any) => c.make))].sort());

    if (method === 'GET' && clean === '/posts') {
      const feed = qs.get('feed') || 'all';
      const page = Math.max(1, Number(qs.get('page')) || 1);
      let list = db.posts.filter((p: any) => p.status === 'published');
      if (feed === 'subscriptions') {
        const u = needAuth();
        const carIds = db.subs.filter((s: any) => s.userId === u.id).map((s: any) => s.carId);
        list = list.filter((p: any) => carIds.includes(p.carId));
      } else if (feed !== 'all') list = list.filter((p: any) => p.category === feed);
      list = [...list].sort((a: any, b: any) => String(b.publishedAt || b.createdAt).localeCompare(String(a.publishedAt || a.createdAt)));
      const total = list.length;
      const items = list.slice((page - 1) * 10, page * 10).map((p: any) => enrich(p, me?.id || 0));
      return Promise.resolve({ items, total, page, hasMore: page * 10 < total });
    }
    if (method === 'GET' && clean.startsWith('/posts/') && !clean.endsWith('/comments')) {
      const p = db.posts.find((x: any) => x.id === Number(clean.split('/')[2]));
      if (!p) return Promise.reject(new Error('not found'));
      if (p.status === 'draft_1c' && p.authorId !== me?.id) return Promise.reject(new Error('forbidden'));
      if (p.authorId !== me?.id) p.views++;
      const postComments = db.comments.filter((c: any) => c.postId === p.id).sort((a: any, b: any) => a.createdAt.localeCompare(b.createdAt)).map((c: any) => ({
        ...c,
        author: { id: c.authorId, name: db.users.find((u: any) => u.id === c.authorId)?.name || '?', avatarUrl: db.users.find((u: any) => u.id === c.authorId)?.avatarUrl || null, dealerStatus: db.users.find((u: any) => u.id === c.authorId)?.dealerStatus || 'none' },
      }));
      return Promise.resolve({ ...enrich(p, me?.id || 0), views: p.views, comments: postComments });
    }
    if (method === 'POST' && clean === '/posts') {
      const u = needAuth();
      let car: any = null;
      if (body?.carId != null && body.carId !== '') {
        car = db.cars.find((c: any) => c.id === Number(body.carId));
        if (!car || car.ownerId !== u.id) return Promise.reject(new Error('not your car'));
      } else if (!['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('not your car'));
      const post = {
        id: nextId(), carId: car ? car.id : null, authorId: u.id, status: 'published', isPromo: !car,
        category: body.category || 'other', title: body.title || 'Без названия', text: body.text || '',
        photos: body.photos || [], tags: body.tags || [], mileage: body.mileage != null ? Number(body.mileage) : null,
        hideCosts: !!body.hideCosts, works: body.works || [], parts: body.parts || [],
        totalCost: body.totalCost != null && body.totalCost !== '' ? Number(body.totalCost) : null,
        orderNumber: null, visitDate: null, views: 0, publishedAt: iso(Date.now()), createdAt: iso(Date.now()),
      };
      if (car && post.mileage != null && post.mileage > car.mileage) car.mileage = post.mileage;
      db.posts.push(post); save();
      return Promise.resolve(enrich(post, u.id));
    }
    if (method === 'PATCH' && clean.startsWith('/posts/')) {
      const u = needAuth();
      const p = db.posts.find((x: any) => x.id === Number(clean.split('/')[2]));
      if (!p || p.authorId !== u.id) return Promise.reject(new Error('forbidden'));
      ['title', 'text', 'category', 'photos', 'works', 'parts'].forEach((k) => { if (body[k] != null) p[k] = body[k]; });
      if (body.tags != null) p.tags = body.tags;
      if (body.mileage != null) p.mileage = Number(body.mileage);
      if (body.hideCosts != null) p.hideCosts = !!body.hideCosts;
      if (body.totalCost !== undefined) p.totalCost = body.totalCost == null || body.totalCost === '' ? null : Number(body.totalCost);
      save();
      return Promise.resolve(enrich(p, u.id));
    }
    if (method === 'POST' && clean.endsWith('/publish')) {
      const u = needAuth();
      const p = db.posts.find((x: any) => x.id === Number(clean.split('/')[2]));
      if (!p || p.authorId !== u.id) return Promise.reject(new Error('forbidden'));
      p.status = 'published'; p.publishedAt = iso(Date.now());
      const car = db.cars.find((c: any) => c.id === p.carId);
      if (car && p.mileage != null && p.mileage > car.mileage) { car.mileage = p.mileage; car.lastServiceAt = p.visitDate || iso(Date.now()); }
      save();
      return Promise.resolve(enrich(p, u.id));
    }
    if (method === 'POST' && clean.endsWith('/like')) {
      const u = needAuth();
      const postId = Number(clean.split('/')[2]);
      const i = db.likes.findIndex((l: any) => l.postId === postId && l.userId === u.id);
      if (i >= 0) db.likes.splice(i, 1); else db.likes.push({ id: nextId(), postId, userId: u.id });
      save();
      return Promise.resolve({ likes: db.likes.filter((l: any) => l.postId === postId).length, liked: i < 0 });
    }
    if (method === 'DELETE' && clean.startsWith('/posts/')) {
      const u = needAuth();
      const p = db.posts.find((x: any) => x.id === Number(clean.split('/')[2]));
      if (!p) return Promise.reject(new Error('not found'));
      if (p.authorId !== u.id && !['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      db.posts = db.posts.filter((x: any) => x.id !== p.id);
      db.comments = db.comments.filter((c: any) => c.postId !== p.id);
      db.likes = db.likes.filter((l: any) => l.postId !== p.id);
      save();
      return Promise.resolve({ ok: true });
    }
    if (method === 'DELETE' && clean.startsWith('/comments/')) {
      const u = needAuth();
      const c = db.comments.find((x: any) => x.id === Number(clean.split('/')[2]));
      if (!c) return Promise.reject(new Error('not found'));
      if (c.authorId !== u.id && !['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      db.comments = db.comments.filter((x: any) => x.id !== c.id);
      save();
      return Promise.resolve({ ok: true });
    }

    if (method === 'GET' && clean.endsWith('/comments')) {
      const postId = Number(clean.split('/')[2]);
      return Promise.resolve(db.comments.filter((c: any) => c.postId === postId).sort((a: any, b: any) => a.createdAt.localeCompare(b.createdAt)).map((c: any) => ({
        ...c, author: { id: c.authorId, name: db.users.find((u: any) => u.id === c.authorId)?.name || '?', avatarUrl: db.users.find((u: any) => u.id === c.authorId)?.avatarUrl || null, dealerStatus: db.users.find((u: any) => u.id === c.authorId)?.dealerStatus || 'none' },
      })));
    }
    if (method === 'POST' && clean.endsWith('/comments')) {
      const u = needAuth();
      if (!String(body?.text || '').trim()) throw new Error('Пустой комментарий');
      const c = { id: nextId(), postId: Number(clean.split('/')[2]), authorId: u.id, parentId: body.parentId ? Number(body.parentId) : null, text: String(body.text).trim(), createdAt: iso(Date.now()) };
      db.comments.push(c); save();
      return Promise.resolve({ ...c, author: { id: u.id, name: u.name, avatarUrl: u.avatarUrl, dealerStatus: u.dealerStatus } });
    }

    if (method === 'POST' && clean === '/uploads') {
      needAuth();
      const files: File[] = body?._files || [];
      if (!files.length) return Promise.reject(new Error('Нет файлов'));
      return Promise.all(files.map((f: File) => new Promise<string>((ok, err) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = err;
        r.readAsDataURL(f);
      }))).then((urls) => ({ urls }));
    }
    if (method === 'POST' && clean === '/admin/simulate-1c') {
      const u = needAuth();
      const car = db.cars.find((c: any) => c.id === Number(body?.carId));
      if (!car) return Promise.reject(new Error('Авто не найдено'));
      if (car.ownerId !== u.id && !['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      const mileage = car.mileage + 400 + Math.floor(Math.random() * 2500);
      const orderNumber = 'ЗН-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      const works = [{ name: 'Замена масла ДВС', cost: 8900 }, { name: 'Замена салонного фильтра', cost: 2400 }].slice(0, 1 + Math.floor(Math.random() * 2));
      const parts = [{ name: 'Масляный фильтр', cost: 1200 }];
      const total = [...works, ...parts].reduce((s, w) => s + (w.cost || 0), 0);
      const draft = { id: nextId(), carId: car.id, authorId: u.id, status: 'draft_1c', category: 'service', isPromo: false, title: 'Визит на сервис (демо 1С)', text: '', photos: [], tags: [], mileage, hideCosts: false, works, parts, totalCost: total, orderNumber, visitDate: iso(Date.now()), views: 0, publishedAt: null, createdAt: iso(Date.now()) };
      car.mileage = mileage; car.lastServiceAt = draft.visitDate;
      db.posts.push(draft); save();
      return Promise.resolve({ ok: true, draftId: draft.id, carId: car.id, mileage, orderNumber, works, parts, total });
    }

    if (method === 'GET' && clean === '/dealer/summary') {
      const u = needAuth();
      if (!['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      return Promise.resolve({
        cars: db.cars.length,
        bj: db.posts.filter((p: any) => p.status === 'published').length,
        visits: db.posts.filter((p: any) => p.orderNumber != null || p.status === 'draft_1c').length,
      });
    }
    if (method === 'GET' && clean === '/dealer/clients') {
      const u = needAuth();
      if (!['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      const q = (qs.get('q') || '').trim().toLowerCase();
      return Promise.resolve(db.users.filter((x: any) => !q || (x.name + ' ' + (x.phone || '') + ' ' + (x.email || '')).toLowerCase().includes(q)).map((x: any) => ({
        id: x.id, name: x.name, phone: x.phone, email: x.email, avatarUrl: x.avatarUrl, dealerStatus: x.dealerStatus, role: x.role,
        cars: db.cars.filter((c: any) => c.ownerId === x.id).map(({ ownerId, isPublic, ...c }: any) => c),
      })));
    }
    if (method === 'PATCH' && clean.startsWith('/dealer/clients/')) {
      const u = needAuth();
      if (!['dealer', 'admin'].includes(u.role)) return Promise.reject(new Error('forbidden'));
      const id = Number(clean.split('/')[3]);
      const user = db.users.find((x: any) => x.id === id);
      if (!user) return Promise.reject(new Error('not found'));
      if (!['none', 'client', 'vip'].includes(body?.dealerStatus)) return Promise.reject(new Error('bad status'));
      user.dealerStatus = body.dealerStatus; save();
      return Promise.resolve({ id, dealerStatus: user.dealerStatus });
    }

    return Promise.reject(new Error('Демо-режим: метод не поддержан (' + method + ' ' + apiPath + ')'));
  },
};

export const DEMO_PASSWORD = 'Ravage';
export type { Comment, Post };
