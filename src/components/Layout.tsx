import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../App';

const items = [
  { to: '/', label: 'Лента', icon: '📰' },
  { to: '/cars', label: 'База машин', icon: '🚗' },
  { to: '/garage', label: 'Конюшня', icon: '🐴', badge: true },
  { to: '/profile', label: 'Профиль', icon: '👤' },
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
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800 safe-top">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
          <span className="text-xl">🏎</span>
          <span className="font-bold text-lg tracking-tight">Ипподром</span>
          {drafts > 0 && (
            <span className="ml-auto text-xs px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30">
              🔧 Новых визитов: {drafts}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-3 pb-28 pt-4">
        {ready ? <Outlet /> : <div className="py-20 text-center text-slate-500">Загрузка…</div>}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800 safe-bottom">
        <div className="max-w-2xl mx-auto flex">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === '/'}
              className={({ isActive }) =>
                'relative flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] ' +
                (isActive ? 'text-orange-400' : 'text-slate-400')
              }
            >
              <span className="text-xl leading-none">{it.icon}</span>
              {it.label}
              {it.badge && drafts > 0 && (
                <span className="absolute top-1.5 right-1/2 translate-x-4 min-w-4 h-4 px-1 rounded-full bg-orange-500 text-white text-[10px] flex items-center justify-center">
                  {drafts}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
