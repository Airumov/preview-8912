import { useEffect, useRef, useState } from 'react';
import type { TouchEvent } from 'react';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { BarChart3, CarFront, Home, Warehouse } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../App';

const items = [
  { to: '/', label: 'Лента', icon: Home },
  { to: '/cars', label: 'База машин', icon: CarFront },
  { to: '/garage', label: 'Паркинг', icon: Warehouse, badge: true },
  { to: '/analytics', label: 'Анализ', icon: BarChart3 },
];

const MAIN_TABS = items.map((i) => i.to);

// P-09: жест не перехватываем, если касание началось на поле ввода, элементе с data-no-swipe
// или внутри горизонтально-скроллируемого контейнера (капсулы фильтров, галереи) —
// чтобы свайп не конфликтовал с горизонтальным скроллом.
function swipeBlocked(target: EventTarget | null): boolean {
  let el = target as HTMLElement | null;
  while (el && el !== document.body) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return true;
    if (el.hasAttribute('data-no-swipe')) return true;
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1) return true;
    el = el.parentElement;
  }
  return false;
}

export default function Layout() {
  const { user, ready } = useAuth();
  const [drafts, setDrafts] = useState(0);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [anim, setAnim] = useState<{ dir: 'left' | 'right'; n: number } | null>(null);
  const touch = useRef<{ x: number; y: number; ok: boolean } | null>(null);

  useEffect(() => {
    if (!user) { setDrafts(0); return; }
    api.cars('current')
      .then((cs: any[]) => setDrafts(cs.reduce((s, c) => s + (c.drafts || 0), 0)))
      .catch(() => {});
  }, [user]);

  // P-09: переход между главными вкладками с лёгкой анимацией слайда — по свайпу и по кнопкам навигации.
  const go = (to: string, dir?: 'left' | 'right') => {
    const i = MAIN_TABS.indexOf(pathname);
    const j = MAIN_TABS.indexOf(to);
    if (j < 0 || j === i) return;
    navigate(to);
    setAnim({ dir: dir || (j > i ? 'right' : 'left'), n: Date.now() });
  };

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, ok: MAIN_TABS.includes(pathname) && !swipeBlocked(e.target) };
  };

  const onTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (!touch.current?.ok) { touch.current = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      const i = MAIN_TABS.indexOf(pathname);
      const j = dx < 0 ? Math.min(i + 1, MAIN_TABS.length - 1) : Math.max(i - 1, 0);
      if (i >= 0 && j !== i) go(MAIN_TABS[j], dx < 0 ? 'right' : 'left');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="fixed top-0 inset-x-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/10 safe-top">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
          <Link to="/profile" className="flex items-center gap-2.5 min-w-0 mr-auto group">
            <span className="w-9 h-9 rounded-full bg-zinc-800 border border-white/10 group-hover:border-orange-500/60 transition-colors flex items-center justify-center text-lg shrink-0">
              {user ? (user.avatarUrl || '🙂') : '👤'}
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-sm leading-tight truncate max-w-[150px]">{user ? user.name : 'Ипподром'}</span>
              <span className="block text-[10px] text-slate-400">{user ? (user.dealerStatus === 'vip' ? 'VIP-клиент' : user.dealerStatus === 'client' ? 'Клиент дилера' : 'Профиль') : 'Войти'}</span>
            </span>
          </Link>
          {drafts > 0 && (
            <span className="text-xs px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30 shrink-0">
              🔧 Новых заказ-нарядов: {drafts}
            </span>
          )}
        </div>
      </header>

      <main
        key={anim?.n ?? 0}
        className={'flex-1 w-full max-w-2xl mx-auto px-3 pb-28 pt-[calc(4.5rem+env(safe-area-inset-top,0px))] ' + (anim ? (anim.dir === 'right' ? 'slide-anim-right' : 'slide-anim-left') : '')}
        onAnimationEnd={(e) => { if (e.target === e.currentTarget) setAnim(null); }}
      >
        {ready ? <Outlet /> : <div className="py-20 text-center text-slate-500">Загрузка…</div>}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-50 bg-slate-950/85 backdrop-blur-md border-t border-white/10 safe-bottom">
        <div className="max-w-2xl mx-auto flex px-2">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === '/'}
              onClick={(e) => { e.preventDefault(); go(it.to); }}
              className={({ isActive }) =>
                'flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] rounded-xl mx-0.5 my-1 transition-colors ' +
                (isActive ? 'text-orange-400 bg-orange-500/10' : 'text-zinc-400 hover:text-zinc-200')
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <it.icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
                    {it.badge && drafts > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-orange-500 text-white text-[10px] leading-4 flex items-center justify-center border border-slate-950">
                        {drafts}
                      </span>
                    )}
                  </span>
                  {it.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
