import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Gauge, Heart, MessageCircle, ShoppingBag, Sparkles, Wrench } from 'lucide-react';
import type { Post } from '../lib/types';
import { api } from '../lib/api';
import { useAuth } from '../App';
import { timeAgo, money, num } from '../lib/utils';
import { isImgUrl } from './Photo';

export const CATS: Record<string, string> = { service: 'ТО и сервис', tuning: 'Тюнинг', purchases: 'Покупки', other: 'Разное' };
const CAT_ICONS: Record<string, any> = { service: Wrench, tuning: Sparkles, purchases: ShoppingBag };
const CAT_COLORS: Record<string, string> = {
  service: 'bg-sky-500/15 text-sky-300 border-sky-500/20',
  tuning: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/20',
  purchases: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  other: 'bg-zinc-700/40 text-zinc-300 border-white/5',
};

export function Cover({ photo, className = 'h-40' }: { photo?: string; className?: string }) {
  if (!photo) return null;
  return isImgUrl(photo) ? (
    <img src={photo} alt="" className={'w-full object-cover ' + className} />
  ) : (
    <div className={'w-full flex items-center justify-center text-6xl bg-gradient-to-br from-zinc-800 to-zinc-900 ' + className}>{photo}</div>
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
  const CatIcon = CAT_ICONS[post.category] || null;

  const like = async () => {
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    try {
      const r = await api.like(post.id);
      setLiked(r.liked); setLikes(r.likes);
    } catch {}
  };

  return (
    <article className={post.isPromo ? 'rounded-2xl p-[1.5px] bg-gradient-to-r from-orange-500/70 via-amber-400/40 to-emerald-500/20' : ''}>
      <div className={(post.isPromo ? 'card overflow-hidden bg-zinc-900 border-0' : 'card overflow-hidden')}>
        <Link to={`/posts/${post.id}`}>
          <div className="flex items-center gap-3 p-4 pb-0">
            <div className="w-10 h-10 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-lg shrink-0">{post.author.avatarUrl || '🙂'}</div>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{post.author?.name || '—'} <DealerBadge status={post.author?.dealerStatus} /></div>
              <div className="text-xs text-slate-400 truncate">{post.car ? `${post.car.make} ${post.car.model} · ` : ''}{timeAgo(post.publishedAt || post.createdAt)}</div>
            </div>
          </div>
          <div className="px-4 pt-3">
            <h3 className="font-semibold leading-snug">{post.title}</h3>
            <div className="flex flex-wrap gap-2 mt-2">
              {post.isPromo && <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">От дилера</span>}
              <span className={'inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ' + (CAT_COLORS[post.category] || CAT_COLORS.other)}>
                {CatIcon && <CatIcon size={11} />}{CATS[post.category] || CATS.other}
              </span>
              {post.mileage != null && (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-300 border border-white/5">
                  <Gauge size={11} />{num(post.mileage)} км
                </span>
              )}
              {(post.tags || []).slice(0, 4).map((t) => (
                <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800/60 text-zinc-400 border border-white/5">#{t}</span>
              ))}
            </div>
          </div>
          {cover && <div className="mt-3"><Cover photo={cover} /></div>}
          {post.text && <p className="px-4 pt-3 text-sm text-slate-300 line-clamp-3">{post.text}</p>}
        </Link>
        <div className="flex items-center gap-4 p-4 text-sm text-zinc-400">
          <button onClick={like} className={'flex items-center gap-1.5 transition-colors ' + (liked ? 'text-orange-400' : 'hover:text-zinc-200')}>
            <Heart size={16} className={liked ? 'fill-orange-400' : ''} /> {likes}
          </button>
          <Link to={`/posts/${post.id}`} className="flex items-center gap-1.5 hover:text-zinc-200"><MessageCircle size={16} /> {post.commentsCount}</Link>
          <span className="flex items-center gap-1.5"><Eye size={16} /> {post.views}</span>
          {!post.hideCosts && post.totalCost != null && <span className="ml-auto text-emerald-400 font-medium">{money(post.totalCost)}</span>}
          {post.hideCosts && post.totalCost != null && <span className="ml-auto text-slate-600">цены скрыты</span>}
        </div>
      </div>
    </article>
  );
}
