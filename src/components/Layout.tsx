import { useEffect, useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import { BarChart3, CarFront, Home, Warehouse } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../App';

const items = [
  { to: '/', label: 'Лента', icon: Home },
  { to: '/cars', label: 'База машин', icon: CarFront },
  { to: '/garage', label: 'Паркинг', icon: Warehouse, badge: true },
  { to: '/analytics', label: 'Анализ', icon: BarChart3 },
];

export default function Layout() {
  const { user, ready } = useAuth();
  const [drafts, setDrafts] = useState(0);

  useEffect(() => {
    if (!user) { setDrafts(0); return; }
    api.cars('current')
      .then((cs: any[]) => setDrafts(cs.reduce((s, c) => s + (c.drafts || 0), 0)))
      .catch(() => {});
  }, [user]);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-white/10 safe-top">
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

      <main className="max-w-2xl mx-auto px-3 pb-28 pt-4">
        {ready ? <Outlet /> : <div className="py-20 text-center text-slate-500">Загрузка…</div>}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/85 backdrop-blur-md border-t border-white/10 safe-bottom">
        <div className="max-w-2xl mx-auto flex px-2">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === '/'}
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
