import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Cog, Gauge, Layers } from 'lucide-react';
import { api } from '../lib/api';
import { isImgUrl } from '../components/Photo';
import { num } from '../lib/utils';

export const Stars = ({ r }: { r?: number }) => (
  <span className="text-amber-400 text-sm tracking-tight">
    {'★'.repeat(Math.round(r || 0)) || '—'}<span className="text-slate-600 ml-1">{r?.toFixed(1) ?? ''}</span>
  </span>
);

const RANK_STYLE: Record<number, string> = {
  1: 'bg-amber-400/90 text-zinc-950',
  2: 'bg-zinc-300/90 text-zinc-950',
  3: 'bg-orange-700/90 text-amber-100',
};

export default function Catalog() {
  const [q, setQ] = useState('');
  const [make, setMake] = useState('');
  const [sort, setSort] = useState('rating');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [makes, setMakes] = useState<string[]>([]);

  useEffect(() => { api.makes().then(setMakes).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => api.catalog({ q, make, sort }).then(setItems).catch(() => {}).finally(() => setLoading(false)), 150);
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
          <Link key={c.id} to={`/cars/${c.id}`} className="card overflow-hidden block active:bg-zinc-900 transition-colors">
            <div className="relative">
              {isImgUrl(c.photoUrl) ? (
                <img src={c.photoUrl} alt="" className="w-full aspect-video object-cover" />
              ) : (
                <div className="w-full aspect-video bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center text-7xl">{c.photoUrl || '🚗'}</div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-transparent px-4 pt-8 pb-3">
                <div className="font-semibold truncate">{c.make} {c.model} <span className="text-slate-400 font-normal">{c.year}</span></div>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Stars r={c.rating} />
                  <span className="text-[11px] text-slate-500">📝 {c.postsCount} · ❤️ {c.likes} · 💬 {c.comments} · 👥 {c.subs ?? 0}</span>
                </div>
              </div>
              {c.rank && (
                <span className={'absolute top-2 left-2 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold border border-white/10 ' + (RANK_STYLE[c.rank] || 'bg-zinc-800/80 text-zinc-300')}>
                  #{c.rank}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2 px-4 py-3">
              {c.engine && <span className="chip"><Cog size={11} /> {c.engine}</span>}
              <span className="chip"><Calendar size={11} /> {c.year}</span>
              {c.generation && <span className="chip"><Layers size={11} /> {c.generation}</span>}
              {c.mileage != null && <span className="chip"><Gauge size={11} /> {num(c.mileage)} км</span>}
            </div>
          </Link>
        ))}
        {loading && <div className="py-10 text-center text-slate-500 text-sm">Загрузка…</div>}
        {!loading && !items.length && <div className="py-16 text-center text-slate-500">Ничего не найдено</div>}
      </div>
    </div>
  );
}
