import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../App';
import { num } from '../lib/utils';
import { BookOpenText, Car, FileCheck } from 'lucide-react';

const STATUS_LABEL: Record<string, string> = { none: 'Не клиент', client: 'Клиент', vip: 'VIP' };
const STATUS_CLASS: Record<string, string> = {
  none: 'bg-slate-700 text-slate-300',
  client: 'bg-sky-500/15 text-sky-300',
  vip: 'bg-amber-500/15 text-amber-300',
};

export default function Dealer() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [q, setQ] = useState('');
  const [clients, setClients] = useState<any[]>([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user) return;
    api.dealerSummary().then(setSummary).catch((e) => setErr(e.message));
    api.dealerClients().then(setClients).catch((e) => setErr(e.message));
  }, [user]);

  if (!user) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl mb-4">📊</div>
        <p className="text-slate-400 mb-4">Панель дилера доступна после входа</p>
        <a href="#/login" className="btn-primary inline-block">Войти</a>
      </div>
    );
  }

  const search = () => api.dealerClients(q.trim()).then(setClients).catch((e) => setErr(e.message));
  const setStatus = async (id: number, dealerStatus: string) => {
    try {
      await api.dealerSetStatus(id, dealerStatus);
      setClients((cs) => cs.map((c) => (c.id === id ? { ...c, dealerStatus } : c)));
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-1">Панель дилера</h1>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-slate-500">Клиенты, паркинги и интеграция 1С</p>
        <Link to="/garage/promo/new" className="btn-primary text-sm">＋ Пост от дилера</Link>
      </div>

      {err && <div className="text-sm text-red-400 mb-3">{err}</div>}

      {summary && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="card py-3"><Car size={16} className="mx-auto text-orange-400 mb-1" /><div className="text-lg font-bold">{summary.cars}</div><div className="text-[11px] text-slate-400">авто в паркингах</div></div>
          <div className="card py-3"><BookOpenText size={16} className="mx-auto text-sky-300 mb-1" /><div className="text-lg font-bold">{summary.bj}</div><div className="text-[11px] text-slate-400">активных БЖ</div></div>
          <div className="card py-3"><FileCheck size={16} className="mx-auto text-emerald-400 mb-1" /><div className="text-lg font-bold">{summary.visits}</div><div className="text-[11px] text-slate-400">визитов из 1С</div></div>
        </div>
      )}

      <div className="flex gap-2 mt-4 mb-2">
        <input className="input" placeholder="Поиск: имя, телефон или VIN…" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
        <button onClick={search} className="btn-primary shrink-0">Найти</button>
      </div>

      <div className="space-y-3">
        {clients.map((c) => (
          <div key={c.id} className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-lg shrink-0">{c.avatarUrl || '🙂'}</div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{c.name} {c.role === 'admin' && <span className="text-[10px] text-orange-300">admin</span>}</div>
                <div className="text-xs text-slate-400 truncate">{c.phone || c.email || '—'}</div>
              </div>
              <select className={'text-xs rounded-full px-2 py-1 border-0 ' + (STATUS_CLASS[c.dealerStatus] || STATUS_CLASS.none)}
                value={c.dealerStatus} onChange={(e) => setStatus(c.id, e.target.value)}>
                {['none', 'client', 'vip'].map((s) => <option key={s} value={s} className="bg-slate-900 text-slate-200">{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            {c.cars?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.cars.map((car: any) => (
                  <span key={car.id} className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {car.make} {car.model}{car.vin ? ` · ${car.vin}` : ''} · {num(car.mileage)} км
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {!clients.length && !err && <div className="py-10 text-center text-slate-500 text-sm">Клиенты не найдены</div>}
      </div>
    </div>
  );
}
