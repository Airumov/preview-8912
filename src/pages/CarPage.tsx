import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../App';
import { num } from '../lib/utils';
import PostCard from '../components/PostCard';
import { CarPhoto } from '../components/Photo';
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
      <div className="card p-4 mt-2">
        <div className="flex gap-4 items-center">
          <CarPhoto url={car.photoUrl} className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-5xl shrink-0" />
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight">{car.make} {car.model}</h1>
            <div className="text-sm text-slate-400">{car.year}{car.generation ? ` · ${car.generation}` : ''}{car.engine ? ` · ${car.engine}` : ''}</div>
            <div className="mt-1.5"><Stars r={car.rating} /></div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 mt-4 text-center">
          <div className="bg-slate-800/50 rounded-xl py-2"><div className="text-sm font-bold">{car.postsCount}</div><div className="text-[11px] text-slate-400">записей БЖ</div></div>
          <div className="bg-slate-800/50 rounded-xl py-2"><div className="text-sm font-bold">{car.likes}</div><div className="text-[11px] text-slate-400">лайков</div></div>
          <div className="bg-slate-800/50 rounded-xl py-2"><div className="text-sm font-bold">{car.comments}</div><div className="text-[11px] text-slate-400">комментариев</div></div>
          <div className="bg-slate-800/50 rounded-xl py-2"><div className="text-sm font-bold">{car.subs ?? 0}</div><div className="text-[11px] text-slate-400">подписчиков</div></div>
        </div>
        {isOwner && car.vin && <div className="mt-3 text-xs text-slate-500">VIN: <span className="text-slate-300">{car.vin}</span> · пробег {num(car.mileage)} км</div>}
        {isOwner && (
          <Link to={`/garage/car/${car.id}/new`} className="btn-primary w-full mt-4">✏️ Написать в БЖ</Link>
        )}
        {!isOwner && (
          <button onClick={toggleSub} className={(car.subscribed ? 'btn-ghost border border-slate-700' : 'btn-primary') + ' w-full mt-4'}>
            {car.subscribed ? '✓ Вы подписаны' : '🔔 Подписаться на авто'}
          </button>
        )}
      </div>

      <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mt-6 mb-2">Бортжурнал</h2>
      <div className="space-y-3">
        {posts.map((p) => <PostCard key={p.id} post={p} />)}
        {!posts.length && <div className="py-10 text-center text-slate-500 text-sm">Записей пока нет</div>}
      </div>
    </div>
  );
}
