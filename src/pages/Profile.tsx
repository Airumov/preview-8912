import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../App';
import type { Car } from '../lib/types';
import { num } from '../lib/utils';
import { Car as CarIcon, FileCheck, Gauge } from 'lucide-react';

const AVATARS = ['🙂', '🧔', '👩‍🦰', '🧑', '👱', '👨‍💻', '👩‍🔧', '🏍'];
const STATUS: Record<string, string> = { none: 'Не клиент дилера', client: 'Клиент дилерского центра', vip: 'VIP-клиент' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [name, setName] = useState(user?.name || '');
  const [showAdmin, setShowAdmin] = useState(false);
  const [testCarId, setTestCarId] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<null | { ok: boolean; text: string; draftId?: number }>(null);

  useEffect(() => { if (user) api.cars('current').then(setCars).catch(() => {}); }, [user]);
  useEffect(() => { if (user) setName(user.name); }, [user?.id]);
  useEffect(() => { if (cars.length && !testCarId) setTestCarId(cars[0].id); }, [cars]);

  if (!user) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl mb-4">👤</div>
        <p className="text-slate-400 mb-4">Профиль доступен после входа</p>
        <Link to="/login" className="btn-primary">Войти</Link>
      </div>
    );
  }

  const nextAvatar = () => {
    const i = AVATARS.indexOf(user.avatarUrl || '🙂');
    const next = AVATARS[(i + 1) % AVATARS.length];
    setUser({ ...user, avatarUrl: next });
    api.updateMe({ avatarUrl: next } as any);
  };

  const saveName = () => {
    if (name.trim() && name !== user.name) {
      setUser({ ...user, name: name.trim() });
      api.updateMe({ name: name.trim() } as any);
    }
  };

  const logout = () => { api.logout(); setUser(null); navigate('/'); };

  const testWebhook = async (car: Car) => {
    setTesting(true); setTestResult(null);
    try {
      const r = await api.simulate1c(car.id);
      setTestResult({
        ok: true,
        text: `✅ Черновик №${r.draftId} создан: ${car.make} ${car.model}, заказ-наряд ${r.orderNumber}, пробег ${r.mileage} км. Проверьте Паркинг — там бейдж «Новый заказ-наряд из 1С».`,
        draftId: r.draftId,
      });
      api.cars('current').then(setCars).catch(() => {});
    } catch (e: any) {
      setTestResult({ ok: false, text: '❌ ' + (e.message || 'Ошибка запроса') });
    }
    setTesting(false);
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Профиль</h1>
      <div className="card p-4">
        <div className="flex items-center gap-4">
          <button onClick={nextAvatar} className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-3xl" title="Сменить аватар">
            {user.avatarUrl || '🙂'}
          </button>
          <div className="flex-1">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} />
            <div className="text-xs mt-1.5">
              <span className={'px-2 py-0.5 rounded-full ' + (user.dealerStatus === 'vip' ? 'bg-amber-500/15 text-amber-300' : user.dealerStatus === 'client' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-700 text-slate-400')}>
                {STATUS[user.dealerStatus] || STATUS.none}
              </span>
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-500 mt-3">{user.phone || user.email}</div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3 text-center">
        <div className="card py-3"><CarIcon size={16} className="mx-auto text-orange-400 mb-1" /><div className="text-lg font-bold">{cars.length}</div><div className="text-[11px] text-slate-400">авто в паркинге</div></div>
        <div className="card py-3"><FileCheck size={16} className="mx-auto text-emerald-400 mb-1" /><div className="text-lg font-bold">{cars.reduce((s, c) => s + (c.drafts || 0), 0)}</div><div className="text-[11px] text-slate-400">черновиков из 1С</div></div>
        <div className="card py-3"><Gauge size={16} className="mx-auto text-amber-300 mb-1" /><div className="text-lg font-bold">{cars.length ? num(Math.max(...cars.map((c) => c.mileage))) : '—'}</div><div className="text-[11px] text-slate-400">макс. пробег</div></div>
      </div>

      <div className="card mt-3">
        <button onClick={() => setShowAdmin(!showAdmin)} className="w-full flex items-center justify-between p-3.5 text-sm font-medium">
          <span>⚙️ Инструменты (тест интеграции 1С)</span>
          <span className="text-slate-500">{showAdmin ? '▲' : '▼'}</span>
        </button>
        {showAdmin && (
          <div className="px-3.5 pb-3.5 space-y-3">
            <div>
              <label className="label">Авто из паркинга для теста</label>
              <select className="input" value={testCarId ?? ''} onChange={(e) => setTestCarId(Number(e.target.value))}>
                {cars.length === 0 && <option value="">Нет авто в текущем паркинге</option>}
                {cars.map((c) => (
                  <option key={c.id} value={c.id}>{c.make} {c.model} · {num(c.mileage)} км{c.vin ? ` · VIN ${c.vin}` : ''}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => { const c = cars.find((x) => x.id === testCarId); if (c) testWebhook(c); }}
              disabled={testing || !testCarId}
              className="btn-primary w-full"
            >
              {testing ? 'Отправка…' : '🛰 Тестовый вебхук из 1С'}
            </button>
            {testResult && (
              <div className={'text-sm rounded-xl p-3 ' + (testResult.ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300')}>
                {testResult.text}
                {testResult.draftId && (
                  <Link to={`/garage/draft/${testResult.draftId}`} className="btn-ghost w-full mt-2">🔧 Оформить и опубликовать в БЖ</Link>
                )}
              </div>
            )}
            <p className="text-[11px] text-slate-500">Эмуляция реального визита: сервер сам формирует работы/запчасти и создаёт черновик так же, как настоящий импорт из 1С.</p>
          </div>
        )}
      </div>

      <button onClick={logout} className="btn-ghost w-full mt-4 text-red-400">Выйти</button>

      <div className="text-[11px] text-slate-600 mt-6 text-center">
        {['dealer', 'admin'].includes(user.role || '') && (
          <Link to="/dealer" className="btn-ghost w-full block text-center mt-3">📊 Панель дилера</Link>
        )}
        {user.dealerStatus !== 'none' ? 'Данные дилера подтягиваются из 1С автоматически' : 'Станьте клиентом дилерского центра — и сервисные визиты будут появляться в Паркинге автоматически'}
      </div>
    </div>
  );
}
