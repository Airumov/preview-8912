import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { compressImage } from '../lib/compress';
import { useAuth } from '../App';
import type { Car } from '../lib/types';
import { fmtDate, num } from '../lib/utils';
import { isImgUrl } from '../components/Photo';
import { FileCheck, Gauge, Wrench } from 'lucide-react';

function AddCarModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({ vin: '', make: '', model: '', year: '', generation: '', engine: '' });
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onVin = async (vin: string) => {
    set('vin', vin);
    setErr('');
    if (vin.trim().length >= 10) {
      const info = await api.vinAutofill(vin);
      if (info) setForm((f) => ({ ...f, ...info, year: String(info.year ?? f.year) }));
    }
  };

  const submit = async () => {
    setErr(''); setBusy(true);
    try {
      let photoUrl: string | undefined;
      if (photo) photoUrl = (await api.upload([await compressImage(photo)]))[0];
      await api.addCar({ ...form, year: Number(form.year), photoUrl });
      onAdded(); onClose();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center" data-no-swipe onClick={onClose}>
      <div className="card w-full sm:max-w-md p-4 rounded-b-none sm:rounded-2xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold text-lg mb-3">Добавить авто</h3>
        <div className="space-y-3">
          <div>
            <label className="label">VIN (для автоподтяжки из дилерской истории)</label>
            <input className="input font-mono uppercase" placeholder="WAUZZZ…" value={form.vin} onChange={(e) => onVin(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Марка</label><input className="input" value={form.make} onChange={(e) => set('make', e.target.value)} /></div>
            <div><label className="label">Модель</label><input className="input" value={form.model} onChange={(e) => set('model', e.target.value)} /></div>
            <div><label className="label">Год</label><input className="input" type="number" value={form.year} onChange={(e) => set('year', e.target.value)} /></div>
            <div><label className="label">Поколение</label><input className="input" value={form.generation} onChange={(e) => set('generation', e.target.value)} /></div>
          </div>
          <div><label className="label">Двигатель</label><input className="input" value={form.engine} onChange={(e) => set('engine', e.target.value)} /></div>
          <label className="block">
            <span className="label">Фото авто</span>
            <input type="file" accept="image/*" className="input" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            {photo && <img src={URL.createObjectURL(photo)} className="mt-2 h-20 rounded-xl object-cover" alt="" />}
          </label>
          {err && <div className="text-sm text-red-400">{err}</div>}
          <button onClick={submit} disabled={busy} className="btn-primary w-full">{busy ? 'Добавляем…' : 'Добавить в паркинг'}</button>
        </div>
      </div>
    </div>
  );
}

export default function Garage() {
  const { user } = useAuth();
  const [scope, setScope] = useState<'current' | 'former'>('current');
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [mil, setMil] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!user) { setCars([]); setLoading(false); return; }
    setLoading(true);
    api.cars(scope).then(setCars).catch(() => {}).finally(() => setLoading(false));
  }, [user, scope]);

  if (!user) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl mb-4">🚗</div>
        <p className="text-slate-400 mb-4">Паркинг доступен после входа</p>
        <Link to="/login" className="btn-primary">Войти</Link>
      </div>
    );
  }

  const refresh = () => api.cars(scope).then(setCars).catch(() => {});

  const uploadCarPhoto = async (c: Car, f?: File) => {
    if (!f) return;
    try {
      const [url] = await api.upload([await compressImage(f)]);
      await api.updateCar(c.id, { photoUrl: url });
      refresh();
    } catch (e: any) { alert(e.message); }
  };

  const simulate = async (car: Car) => {
    try { await api.simulate1c(car.id); refresh(); }
    catch (e: any) { alert(e.message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-xl font-bold">Паркинг</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary text-sm">＋ Авто</button>
      </div>

      <div className="flex gap-2 mb-4">
        {([['current', 'Мои авто'], ['former', 'Бывшие авто']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setScope(k)}
            className={'px-4 py-1.5 rounded-full text-sm border ' + (scope === k ? 'bg-orange-500 border-orange-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300')}>
            {l}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {cars.map((c) => {
          const hasDrafts = (c.drafts || 0) > 0;
          return (
            <div key={c.id} className="card overflow-hidden">
              <div className="flex gap-3 p-4">
                <label className="relative w-16 h-16 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-4xl shrink-0 overflow-hidden cursor-pointer" title="Загрузить фото авто">
                  {c.photoUrl && isImgUrl(c.photoUrl)
                    ? <img src={c.photoUrl} className="w-full h-full object-cover" alt="" />
                    : (c.photoUrl || '🚗')}
                  <span className="absolute bottom-0 right-0 bg-orange-500 rounded-tl-lg px-1 text-[10px] leading-4">📷</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadCarPhoto(c, e.target.files?.[0])} />
                </label>
                <div className="min-w-0 flex-1">
                  <Link to={`/cars/${c.id}`} className="font-semibold truncate block">{c.make} {c.model} <span className="text-slate-400 font-normal">{c.year}</span></Link>
                  <div className="text-xs text-slate-400 truncate">{c.engine || ''}{c.generation ? ` · ${c.generation}` : ''}</div>
                  {c.vin && <div className="text-[11px] text-slate-500 mt-0.5 font-mono">VIN {c.vin}</div>}
                </div>
              </div>

              {hasDrafts && (
                <div className="mx-4 mb-3 rounded-xl p-[1px] bg-gradient-to-r from-orange-500/80 via-amber-400/50 to-emerald-500/40">
                  <div className="rounded-xl bg-orange-500/10 p-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-orange-300">
                      <FileCheck size={16} /> Новый заказ-наряд из 1С готов к публикации
                    </div>
                    {(c.draftPosts || []).map((d) => (
                      <div key={d.id} className="flex items-center gap-2 mt-2 text-xs text-zinc-300">
                        <span className="min-w-0 truncate flex-1">{d.title}{d.orderNumber ? ` · ${d.orderNumber}` : ''} · {num(d.mileage ?? null)} км</span>
                        <Link to={`/garage/draft/${d.id}`} className="btn-primary text-xs px-3 py-1.5 shrink-0">Оформить и опубликовать</Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 px-4 pb-2">
                <div className="bg-zinc-800/50 border border-white/5 rounded-xl px-3 py-2">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1"><Gauge size={11} /> Пробег, км</div>
                  <div className="flex items-center gap-1.5">
                    <input className="bg-transparent text-sm font-semibold w-full outline-none" value={mil[c.id] ?? String(c.mileage)}
                      onChange={(e) => setMil((m) => ({ ...m, [c.id]: e.target.value }))} inputMode="numeric" />
                    {(mil[c.id] != null && Number(mil[c.id]) !== c.mileage) && (
                      <button className="text-orange-400 text-xs shrink-0" onClick={() => api.updateCar(c.id, { mileage: Number(mil[c.id]) })}>OK</button>
                    )}
                  </div>
                </div>
                <div className="bg-zinc-800/50 border border-white/5 rounded-xl px-3 py-2">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1"><Wrench size={11} /> Последнее ТО</div>
                  <div className="text-sm font-semibold">{fmtDate(c.lastServiceAt)}</div>
                </div>
              </div>

              <div className="flex gap-2 p-4 pt-0">
                <Link to={`/garage/car/${c.id}/new`} className="btn-ghost flex-1">✏️ Написать в БЖ</Link>
                {scope === 'current' && (
                  <>
                    <button onClick={() => simulate(c)} className="btn-ghost" title="Демо: имитация импорта из 1С">1С ⟶</button>
                    <button onClick={() => api.updateCar(c.id, { status: 'former' })} className="btn-ghost" title="В архив">🗄</button>
                  </>
                )}
                {scope === 'former' && <button onClick={() => api.updateCar(c.id, { status: 'current' })} className="btn-ghost">↩ Вернуть</button>}
              </div>
            </div>
          );
        })}
        {loading && <div className="py-12 text-center text-slate-500 text-sm">Загрузка…</div>}
        {!loading && !cars.length && (
          <div className="py-12 text-center text-slate-500">
            {scope === 'current' ? 'Паркинг пуст. Добавьте первое авто.' : 'Бывших авто пока нет.'}
            <div className="mt-3"><button onClick={() => setShowAdd(true)} className="btn-primary">＋ Добавить авто</button></div>
          </div>
        )}
      </div>

      {showAdd && <AddCarModal onClose={() => setShowAdd(false)} onAdded={refresh} />}
    </div>
  );
}
