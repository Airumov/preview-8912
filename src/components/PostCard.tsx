import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Post } from '../lib/types';
import { api } from '../lib/api';
import { useAuth } from '../App';
import { timeAgo, money, num } from '../lib/utils';
import { isImgUrl } from './Photo';

export const CATS: Record<string, string> = { service: 'ТО и сервис', tuning: 'Тюнинг', purchases: 'Покупки', other: 'Разное' };
const CAT_COLORS: Record<string, string> = {
  service: 'bg-sky-500/15 text-sky-300',
  tuning: 'bg-fuchsia-500/15 text-fuchsia-300',
  purchases: 'bg-emerald-500/15 text-emerald-300',
  other: 'bg-slate-500/15 text-slate-300',
};

export function Cover({ photo, className = 'h-40' }: { photo?: string; className?: string }) {
  if (!photo) return null;
  return isImgUrl(photo) ? (
    <img src={photo} alt="" className={'w-full object-cover ' + className} />
  ) : (
    <div className={'w-full flex items-center justify-center text-6xl bg-gradient-to-br from-slate-800 to-slate-900 ' + className}>{photo}</div>
  );
}

export function DealerBadge({ status }: { status?: string }) {
  if (status !== 'client' && status !== 'vip') return null;
  return (
    <span className={'text-[9px] px-1.5 py-0.5 rounded-full align-middle ' + (status === 'vip' ? 'bg-amber-500/15 text-amber-300' : 'bg-sky-500/15 text-sky-300')}>
      {status === 'vip' ? 'VIP' : 'Клиент'}
    </span>
  );
}

export default function PostCard({ post }: { post: Post }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(!!post.liked);
  const [likes, setLikes] = useState(post.likes);
  const cover = post.photos?.[0];

  const like = async () => {
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    try {
      const r = await api.like(post.id);
      setLiked(r.liked); setLikes(r.likes);
    } catch {}
  };

  return (
    <article className="card overflow-hidden">
      <Link to={`/posts/${post.id}`}>
        <div className="flex items-center gap-3 p-4 pb-0">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-lg shrink-0">{post.author.avatarUrl || '🙂'}</div>
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{post.author?.name || '—'} <DealerBadge status={post.author?.dealerStatus} /></div>
            <div className="text-xs text-slate-400 truncate">{post.car ? `${post.car.make} ${post.car.model} · ` : ''}{timeAgo(post.publishedAt || post.createdAt)}</div>
          </div>
        </div>
        <div className="px-4 pt-3">
          <h3 className="font-semibold leading-snug">{post.title}</h3>
          <div className="flex flex-wrap gap-2 mt-2">
            {post.isPromo && <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300">От дилера</span>}
            <span className={'text-[11px] px-2 py-0.5 rounded-full ' + (CAT_COLORS[post.category] || CAT_COLORS.other)}>{CATS[post.category] || CATS.other}</span>
            {post.mileage != null && <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">{num(post.mileage)} км</span>}
          </div>
        </div>
        {cover && <div className="mt-3"><Cover photo={cover} /></div>}
        {post.text && <p className="px-4 pt-3 text-sm text-slate-300 line-clamp-3">{post.text}</p>}
      </Link>
      <div className="flex items-center gap-4 p-4 text-sm text-slate-400">
        <button onClick={like} className={'flex items-center gap-1.5 ' + (liked ? 'text-orange-400' : '')}>
          {liked ? '❤️' : '🤍'} {likes}
        </button>
        <span>💬 {post.commentsCount}</span>
        <span>👁 {post.views}</span>
        {!post.hideCosts && post.totalCost != null && <span className="ml-auto text-emerald-400 font-medium">{money(post.totalCost)}</span>}
        {post.hideCosts && post.totalCost != null && <span className="ml-auto text-slate-600">цены скрыты</span>}
      </div>
    </article>
  );
}
