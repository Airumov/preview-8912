import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../App';
import type { Comment, Post } from '../lib/types';
import { fmtDate, money, num, timeAgo } from '../lib/utils';
import { CATS, DealerBadge } from '../components/PostCard';
import { PostPhoto } from '../components/Photo';
import { Gauge, Hash } from 'lucide-react';

function CommentView({ c, all, onReply, onDelete, depth }: { c: Comment; all: Comment[]; onReply: (c: Comment) => void; onDelete: (c: Comment) => void; depth: number }) {
  const { user } = useAuth();
  const canDelete = !!user && (['dealer', 'admin'].includes(user.role || '') || c.authorId === user.id);
  return (
    <div className={depth ? 'ml-5 border-l border-slate-800 pl-3 mt-3' : 'mt-4 first:mt-0'}>
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-sm">{c.author?.avatarUrl || '🙂'}</div>
        <span className="text-sm font-medium">{c.author?.name || '—'} <DealerBadge status={c.author?.dealerStatus} /></span>
        <span className="text-xs text-slate-500">{timeAgo(c.createdAt)}</span>
      </div>
      <p className="text-sm text-slate-200 mt-1">{c.text}</p>
      <div className="flex gap-3 mt-1">
        <button onClick={() => onReply(c)} className="text-xs text-slate-500">Ответить</button>
        {canDelete && <button onClick={() => onDelete(c)} className="text-xs text-red-400/70">Удалить</button>}
      </div>
      {all.filter((k) => k.parentId === c.id).map((k) => (
        <CommentView key={k.id} c={k} all={all} onReply={onReply} onDelete={onDelete} depth={depth + 1} />
      ))}
    </div>
  );
}

export default function Post() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    api.post(Number(id)).then(setPost).catch(() => setError('Пост не найден или недоступен'));
    api.comments(Number(id)).then(setComments).catch(() => setComments([]));
  };
  useEffect(load, [id]);

  if (error) return <div className="py-20 text-center text-slate-500">{error}</div>;
  if (!post) return <div className="py-20 text-center text-slate-500">Загрузка…</div>;
  const photos: string[] = Array.isArray(post.photos) ? post.photos : [];
  const tags: string[] = Array.isArray(post.tags) ? post.tags : [];
  const works: any[] = Array.isArray(post.works) ? post.works : [];
  const parts: any[] = Array.isArray(post.parts) ? post.parts : [];

  const like = async () => {
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    try { await api.like(post.id); } catch {}
  };

  const toggleSub = async () => {
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    if (!post?.carId) return;
    try {
      const r = await api.subscribe(post.carId);
      setPost((p) => (p ? { ...p, carSubscribed: r.subscribed, carSubs: r.subs } : p));
    } catch (e: any) { alert(e.message); }
  };

  const delPost = async () => {
    if (!confirm('Удалить пост безвозвратно?')) return;
    try { await api.deletePost(post.id); navigate('/'); } catch (e: any) { alert(e.message); }
  };

  const delComment = async (c: Comment) => {
    if (!confirm('Удалить комментарий?')) return;
    try { await api.deleteComment(c.id); load(); } catch (e: any) { alert(e.message); }
  };

  const send = async () => {
    if (!text.trim()) return;
    if (!user) { window.dispatchEvent(new Event('need-auth')); return; }
    try {
      await api.addComment(post.id, text, replyTo?.id ?? null);
      setText(''); setReplyTo(null); load();
    } catch (e: any) { alert(e.message); }
  };

  const costsVisible = user?.id === post.authorId || !post.hideCosts;

  return (
    <div>
      <Link to="/" className="text-sm text-slate-400">← Лента</Link>

      <div className="card overflow-hidden mt-2">
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-lg">{post.author?.avatarUrl || '🙂'}</div>
          <div className="min-w-0">
            {post.car
              ? <Link to={`/cars/${post.carId}`} className="text-sm font-medium truncate block">{post.car.make} {post.car.model}</Link>
              : <span className="text-sm font-medium truncate block text-orange-300">От дилера</span>}
            <div className="text-xs text-slate-400">{post.author?.name || '—'} <DealerBadge status={post.author?.dealerStatus} /> · {timeAgo(post.publishedAt || post.createdAt)}</div>
          </div>
          <span className="ml-auto text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 shrink-0">{CATS[post.category] || CATS.other}</span>
          {post.isPromo && <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 shrink-0">От дилера</span>}
          {post.carId && user && user.id !== post.authorId && (
            <button
              onClick={toggleSub}
              className={'shrink-0 text-xs px-2.5 py-1 rounded-full border ' +
                (post.carSubscribed ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-orange-500 border-orange-500 text-white')}
            >
              {post.carSubscribed ? '✓ Подписка' : '+ Подписаться'}
            </button>
          )}
        </div>

        <h1 className="px-4 text-xl font-bold leading-snug">{post.title}</h1>
        <div className="flex flex-wrap gap-2 px-4 pt-2">
          {post.mileage != null && <span className="chip"><Gauge size={11} /> {num(post.mileage)} км</span>}
          {tags.map((t) => <span key={t} className="chip text-zinc-400"><Hash size={11} />{t}</span>)}
        </div>

        {photos[0] && (
          <div className="mt-3">
            <PostPhoto photo={photos[0]} className="max-h-96" />
          </div>
        )}

        {post.text && <p className="p-4 text-[15px] leading-relaxed whitespace-pre-line">{post.text}</p>}

        {works.length > 0 || parts.length > 0 ? (
          <div className="mx-4 mb-4 rounded-xl bg-slate-800/50 p-3">
            <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Работы и запчасти{costsVisible ? '' : ' (цены скрыты владельцем)'}</div>
            {[...works.map((w) => [w.name, w.cost, 'работа'] as const), ...parts.map((x) => [x.name, x.cost, 'запчасть'] as const)].map(([name, cost, kind], i) => (
              <div key={i} className="flex justify-between items-center py-1 text-sm border-b border-slate-800 last:border-0">
                <span className="pr-2">{kind === 'запчасть' ? '⚙️ ' : '🔧 '}{name}</span>
                {costsVisible && cost != null && <span className="text-slate-300 shrink-0">{money(cost as number)}</span>}
              </div>
            ))}
            {costsVisible && post.totalCost != null && (
              <div className="flex justify-between pt-2 mt-1 border-t border-slate-700 text-sm font-semibold">
                <span>Итого</span><span className="text-emerald-400">{money(post.totalCost)}</span>
              </div>
            )}
            {post.orderNumber && user?.id === post.authorId && <div className="text-[11px] text-slate-500 mt-2">Заказ-наряд: {post.orderNumber} · визит {fmtDate(post.visitDate)}</div>}
          </div>
        ) : null}

        <div className="flex items-center gap-5 p-4 text-sm text-slate-400 border-t border-slate-800">
          <button onClick={like} className={'flex items-center gap-1.5 ' + (post.liked ? 'text-orange-400' : '')}>{post.liked ? '❤️' : '🤍'} {post.likes ?? 0}</button>
          <span>💬 {post.commentsCount ?? 0}</span>
          <span>👁 {num(post.views)}</span>
          {user && (post.authorId === user.id || ['dealer', 'admin'].includes(user.role || '')) && (
            <button onClick={delPost} className="ml-auto text-xs text-red-400/80 shrink-0">🗑 Удалить</button>
          )}
        </div>
      </div>

      <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mt-6 mb-1">Комментарии</h2>
      {replyTo && (
        <div className="text-xs text-slate-400 mb-2 flex items-center gap-2">
          Ответ для {replyTo.author?.name || '—'}
          <button onClick={() => setReplyTo(null)} className="text-orange-400">отменить</button>
        </div>
      )}
      <div className="card p-3 mt-2">
        <textarea className="input min-h-16" placeholder={user ? 'Ваш комментарий…' : 'Войдите, чтобы комментировать'} value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={send} className="btn-primary w-full mt-2">Отправить</button>
      </div>
      <div className="mt-2">
        {comments.filter((c) => !c.parentId).map((c) => <CommentView key={c.id} c={c} all={comments} onReply={setReplyTo} onDelete={delComment} depth={0} />)}
        {!comments.length && <div className="py-8 text-center text-slate-500 text-sm">Комментариев пока нет</div>}
      </div>
    </div>
  );
}
