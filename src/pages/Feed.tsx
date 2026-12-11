import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Feed as FeedT, Post } from '../lib/types';
import PostCard from '../components/PostCard';

const FILTERS: { k: FeedT; l: string }[] = [
  { k: 'all', l: 'Все' },
  { k: 'subscriptions', l: 'Мои подписки' },
  { k: 'service', l: 'ТО и сервис' },
  { k: 'tuning', l: 'Тюнинг' },
  { k: 'purchases', l: 'Покупки' },
];

export default function Feed() {
  const [filter, setFilter] = useState<FeedT>('all');
  const [items, setItems] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.posts(filter, 1).then((r: any) => { setItems(r.items); setHasMore(r.hasMore); setPage(1); }).catch(() => setItems([])).finally(() => setLoading(false));
  }, [filter]);

  const more = () => {
    const p = page + 1;
    api.posts(filter, p).then((r: any) => { setItems((i) => [...i, ...r.items]); setPage(p); setHasMore(r.hasMore); });
  };

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-3 -mx-3 px-3">
        {FILTERS.map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k)}
            className={'shrink-0 px-3.5 py-1.5 rounded-full text-sm border transition-colors ' +
              (filter === f.k ? 'bg-orange-500 border-orange-500 text-white' : 'bg-zinc-900/70 border-white/10 text-zinc-300')}
          >
            {f.l}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {items.map((p) => <PostCard key={p.id} post={p} />)}
        {loading && <div className="py-10 text-center text-slate-500 text-sm">Загрузка…</div>}
        {!loading && !items.length && <div className="py-16 text-center text-slate-500">{filter === 'subscriptions' ? 'Вы ещё ни на кого не подписаны. Подпишитесь на авто в Базе машин или в БЖ.' : 'Пока пусто. Стань первым — напиши в БЖ из Паркинга.'}</div>}
        {hasMore && !loading && (
          <button onClick={more} className="btn-ghost w-full">Показать ещё</button>
        )}
      </div>
    </div>
  );
}
