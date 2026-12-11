import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { CarPhoto } from '../components/Photo';

export const Stars = ({ r }: { r?: number }) => (
  <span className="text-amber-400 text-sm tracking-tight">
    {'★'.repeat(Math.round(r || 0)) || '—'}<span className="text-slate-600 ml-1">{r?.toFixed(1) ?? ''}</span>
  </span>
);

export default function Catalog() {
  const [q, setQ] = useState('');
  const [make, setMake] = useState('');
  const [sort, setSort] = useState('rating');
  const [items, setItems] = useState<any[]>([]);
  const [makes, setMakes] = useState<string[]>([]);

  useEffect(() => { api.makes().then(setMakes).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => api.catalog({ q, make, sort }).then(setItems).catch(() => {}), 150);
    return () => clearTimeout(t);
  }, [q, make, sort]);

  return (
    <div>
      <h1 className="text-xl font-bold mb-3">База машин</h1>
      <input className="input mb-2" placeholder="Поиск: марка или модель…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex gap-2 mb-4">
        <select className="input flex-1" value={make} onChange={(e) => setMake(e.target.value)}>
          <option value="">Все марки</option>
          {makes.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="input flex-1" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rating">По рейтингу</option>
          <option value="fresh">По свежести записей</option>
        </select>
      </div>

      <div className="space-y-3">
        {items.map((c) => (
          <Link key={c.id} to={`/cars/${c.id}`} className="card p-4 flex gap-3 items-center active:bg-slate-900">
            <CarPhoto url={c.photoUrl} className="w-14 h-14 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-3xl shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold truncate">{c.make} {c.model} <span className="text-slate-400 font-normal">{c.year}</span></div>
              <div className="text-xs text-slate-400 truncate">{c.engine || ''}{c.generation ? ` · ${c.generation}` : ''}</div>
              <div className="flex items-center gap-2 mt-1">
                <Stars r={c.rating} />
                {c.rank && <span className="text-xs text-slate-500 font-medium">#{c.rank}</span>}
                <span className="text-xs text-slate-500">📝 {c.postsCount} · ❤️ {c.likes} · 💬 {c.comments} · 👥 {c.subs ?? 0}</span>
              </div>
            </div>
            <span className="text-slate-600">›</span>
          </Link>
        ))}
        {!items.length && <div className="py-16 text-center text-slate-500">Ничего не найдено</div>}
      </div>
    </div>
  );
}
