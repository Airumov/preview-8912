import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Cog, FileText, Gauge, Heart, Layers, MessageCircle, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../App';
import { num } from '../lib/utils';
import PostCard from '../components/PostCard';
import { isImgUrl } from '../components/Photo';
import { Stars } from './Catalog';

export default function CarPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [car, setCar] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    api.car(Number(id)).then(setCar).catch(() => {});
    api.carPosts(Number(id)).then(setPosts);
  }, [id]);

  if (!car) return <div className="py-20 text-center text-slate-500">Загрузка…</div>;
  const isOwner = user?.id === car.ownerId;

  const toggleSub = async () => {
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    try {
      const r = await api.subscribe(car.id);
      setCar((c: any) => ({ ...c, subscribed: r.subscribed, subs: r.subs }));
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div>
      <Link to="/cars" className="text-sm text-slate-400">← База машин</Link>
      <div className="card overflow-hidden mt-2">
        {isImgUrl(car.photoUrl) ? (
          <div className="relative">
            <img src={car.photoUrl} alt="" className="w-full aspect-video object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-transparent p-4">
              <h1 className="text-lg font-bold leading-tight">{car.make} {car.model}</h1>
              <div className="mt-1"><Stars r={car.rating} /></div>
            </div>
          </div>
        ) : (
          <div className="p-4 flex gap-4 items-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/5 flex items-center justify-center text-5xl shrink-0">{car.photoUrl || '🚗'}</div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-tight">{car.make} {car.model}</h1>
              <div className="mt-1"><Stars r={car.rating} /></div>
            </div>
          </div>
        )}

        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip"><Calendar size={11} /> {car.year}</span>
            {car.generation && <span className="chip"><Layers size={11} /> {car.generation}</span>}
            {car.engine && <span className="chip"><Cog size={11} /> {car.engine}</span>}
            {car.mileage != null && <span className="chip"><Gauge size={11} /> {num(car.mileage)} км</span>}
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3 text-center">
            <div className="bg-zinc-800/50 border border-white/5 rounded-xl py-2"><FileText size={14} className="mx-auto text-sky-300 mb-0.5" /><div className="text-sm font-bold">{car.postsCount}</div><div className="text-[10px] text-slate-400">записей</div></div>
            <div className="bg-zinc-800/50 border border-white/5 rounded-xl py-2"><Heart size={14} className="mx-auto text-orange-400 mb-0.5" /><div className="text-sm font-bold">{car.likes}</div><div className="text-[10px] text-slate-400">лайков</div></div>
            <div className="bg-zinc-800/50 border border-white/5 rounded-xl py-2"><MessageCircle size={14} className="mx-auto text-emerald-400 mb-0.5" /><div className="text-sm font-bold">{car.comments}</div><div className="text-[10px] text-slate-400">коммент.</div></div>
            <div className="bg-zinc-800/50 border border-white/5 rounded-xl py-2"><Users size={14} className="mx-auto text-amber-300 mb-0.5" /><div className="text-sm font-bold">{car.subs ?? 0}</div><div className="text-[10px] text-slate-400">подписчиков</div></div>
          </div>
          {isOwner && car.vin && <div className="mt-3 text-xs text-slate-500">VIN: <span className="text-slate-300">{car.vin}</span> · пробег {num(car.mileage)} км</div>}
          {isOwner && (
            <Link to={`/garage/car/${car.id}/new`} className="btn-primary w-full mt-4">✏️ Написать в БЖ</Link>
          )}
          {!isOwner && (
            <button onClick={toggleSub} className={(car.subscribed ? 'btn-ghost' : 'btn-primary') + ' w-full mt-4'}>
              {car.subscribed ? '✓ Вы подписаны' : '🔔 Подписаться на авто'}
            </button>
          )}
        </div>
      </div>

      <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mt-6 mb-2">Бортжурнал</h2>
      <div className="space-y-3">
        {posts.map((p) => <PostCard key={p.id} post={p} />)}
        {!posts.length && <div className="py-10 text-center text-slate-500 text-sm">Записей пока нет</div>}
      </div>
    </div>
  );
}
