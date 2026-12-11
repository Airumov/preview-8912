// Анализ рынка: официальная статистика ЭПТС — новые легковые PC (49-я неделя 2026).
import { useState } from 'react';
import { Award, BarChart3, Calendar, MapPin, TrendingUp } from 'lucide-react';
import { num } from '../lib/utils';

const PERIOD = '49-я неделя 2026 · 30.11 – 06.12.2026';

const WEEKS = [
  { w: 40, v: 33191, tag: 'пик года' },
  { w: 47, v: 24801, tag: 'дно' },
  { w: 48, v: 28698 },
  { w: 49, v: 29795, tag: 'сейчас' },
];
const MAX_WEEK = 33191;

type Brand = { name: string; v: number; share: number | null; delta: number | null };
const BRANDS: Brand[] = [
  { name: 'LADA', v: 5481, share: 18.4, delta: null },
  { name: 'HAVAL', v: 4203, share: 14.1, delta: 2.2 },
  { name: 'TENET', v: 3568, share: 12.0, delta: null },
  { name: 'CHANGAN', v: 1949, share: 6.5, delta: null },
  { name: 'BELGEE', v: 1717, share: 5.8, delta: 11.6 },
  { name: 'GEELY', v: 1703, share: 5.7, delta: 5.0 },
  { name: 'JELAND', v: 883, share: null, delta: 13.5 },
  { name: 'TOYOTA', v: 858, share: null, delta: null },
  { name: 'JETOUR', v: 704, share: null, delta: null },
  { name: 'GAC', v: 584, share: null, delta: 14.3 },
];

type Model = { name: string; v: number; delta: number | null };
const MODELS: Model[] = [
  { name: 'HAVAL JOLION', v: 1629, delta: null },
  { name: 'TENET T7', v: 1433, delta: null },
  { name: 'TENET T4L', v: 1428, delta: 16.4 },
  { name: 'LADA GRANTA SEDAN', v: 1101, delta: null },
  { name: 'BELGEE X50+', v: 939, delta: 5.6 },
];

type Region = { name: string; v: number; mine?: boolean };
const LEADERS: Region[] = [
  { name: 'Москва', v: 4083 },
  { name: 'Московская область', v: 2287 },
  { name: 'Санкт-Петербург', v: 1839 },
  { name: 'Пермский край', v: 575, mine: true },
];
const MAX_REGION = 4083;

const pct = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + '%';
const fmtShare = (s: number | null) => (s == null ? '—' : s.toFixed(1).replace('.', ',') + '%');

function Delta({ v }: { v: number | null }) {
  if (v == null) return null;
  const good = v >= 0;
  return (
    <span className={'text-[10px] px-1.5 py-0.5 rounded-full ' + (good ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300')}>{pct(v)}</span>
  );
}

const MEDAL = ['text-amber-400', 'text-zinc-300', 'text-orange-500'];

export default function Analytics() {
  const [tab, setTab] = useState(0);

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <BarChart3 size={20} className="text-orange-400 shrink-0" />
        <div>
          <h1 className="text-xl font-bold leading-tight">Анализ рынка</h1>
          <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><Calendar size={11} /> {PERIOD}</div>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-2">
        <div className="card p-3.5 bg-gradient-to-br from-orange-500/20 via-zinc-900/60 to-zinc-900/60 border-orange-500/20">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300"><TrendingUp size={13} className="text-orange-400" /> Продажи за неделю · РФ</div>
          <div className="text-2xl font-bold mt-1 leading-tight">{num(29795)} <span className="text-sm font-normal text-slate-400">шт.</span></div>
          <div className="flex flex-wrap gap-1.5 mt-2"><Delta v={3.8} /><Delta v={-17.3} /></div>
          <div className="text-[10px] text-slate-500 mt-1.5">к 48-й неделе · к АППГ</div>
        </div>
        <div className="card p-3.5 bg-gradient-to-br from-emerald-500/15 via-zinc-900/60 to-zinc-900/60 border-emerald-500/20">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300"><BarChart3 size={13} className="text-emerald-400" /> С начала года · РФ</div>
          <div className="text-2xl font-bold mt-1 leading-tight">{num(1250271)} <span className="text-sm font-normal text-slate-400">шт.</span></div>
          <div className="flex flex-wrap gap-1.5 mt-2"><Delta v={1.9} /></div>
          <div className="text-[10px] text-slate-500 mt-1.5">к АППГ</div>
        </div>
      </div>

      {/* Динамика недель */}
      <div className="card mt-3 p-4">
        <div className="text-sm font-semibold mb-3">Динамика продаж, шт./нед.</div>
        <div className="flex items-end gap-2 h-24">
          {WEEKS.map((wk) => (
            <div key={wk.w} className="flex-1 flex flex-col items-center justify-end h-full">
              <div className="text-[10px] text-slate-400 mb-1">{num(wk.v)}</div>
              <div
                className={'w-full rounded-t-lg ' + (wk.tag === 'сейчас' ? 'bg-gradient-to-t from-orange-600 to-orange-400' : 'bg-zinc-700')}
                style={{ height: Math.max(6, Math.round((wk.v / MAX_WEEK) * 72)) + 'px' }}
              />
              <div className="text-[10px] text-slate-500 mt-1">{wk.w}н.{wk.tag ? ` · ${wk.tag}` : ''}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Сегмент-контрол с вкладками */}
      <div className="card mt-3 p-4">
        <div className="flex gap-1 p-1 rounded-xl bg-zinc-800/60 border border-white/5 mb-3">
          {['ТОП-10 марок', 'ТОП-5 моделей', 'Регионы РФ'].map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={'flex-1 text-xs py-1.5 rounded-lg transition-colors ' + (tab === i ? 'bg-orange-500 text-white font-medium' : 'text-zinc-400 hover:text-zinc-200')}>
              {t}
            </button>
          ))}
        </div>

        {tab === 0 && (
          <div>
            {BRANDS.map((b, i) => {
              const width = Math.round((b.share ?? (b.v / BRANDS[0].v * 100)) / 18.4 * 100);
              return (
                <div key={b.name} className="py-2 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-2">
                    {i < 3 ? <Award size={14} className={MEDAL[i] + ' shrink-0'} /> : <span className="text-[11px] w-4 text-slate-500 shrink-0 text-center">{i + 1}</span>}
                    <span className="text-xs font-medium flex-1 min-w-0 truncate">{b.name}</span>
                    <span className="text-xs text-zinc-300 w-12 text-right shrink-0">{num(b.v)}</span>
                    <span className="text-[10px] text-slate-500 w-10 text-right shrink-0">{fmtShare(b.share)}</span>
                    <span className="w-11 flex justify-end shrink-0">{b.delta != null && <Delta v={b.delta} />}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800/60 overflow-hidden mt-1.5 ml-6">
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-600 to-sky-400" style={{ width: width + '%' }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 1 && (
          <div>
            {MODELS.map((m, i) => (
              <div key={m.name} className="flex items-center gap-2 py-2 border-b border-white/5 last:border-0">
                {i < 3 ? <Award size={14} className={MEDAL[i] + ' shrink-0'} /> : <span className="text-[11px] w-4 text-slate-500 shrink-0 text-center">{i + 1}</span>}
                <span className="text-xs font-medium flex-1 min-w-0 truncate">{m.name}</span>
                <span className="text-xs text-zinc-300 w-12 text-right shrink-0">{num(m.v)}</span>
                <span className="w-11 flex justify-end shrink-0">{m.delta != null && <Delta v={m.delta} />}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 2 && (
          <div>
            <div className="rounded-xl p-[1px] bg-gradient-to-r from-orange-500/60 to-amber-400/30 mb-3">
              <div className="rounded-xl bg-orange-500/10 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin size={14} className="text-orange-300" />
                  <span className="text-sm font-semibold text-orange-300">Пермский край</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-300 ml-auto shrink-0">12-е место в РФ</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="flex-1 min-w-[92px] rounded-xl bg-zinc-900/70 border border-white/5 py-2.5 px-2 text-center">
                    <div className="text-lg font-bold">{num(575)}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">за неделю · <span className="text-emerald-300">+4,0%</span> к 48-й</div>
                  </div>
                  <div className="flex-1 min-w-[92px] rounded-xl bg-zinc-900/70 border border-white/5 py-2.5 px-2 text-center">
                    <div className="text-lg font-bold">1,93%</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">доля рынка РФ</div>
                  </div>
                  <div className="flex-1 min-w-[92px] rounded-xl bg-zinc-900/70 border border-white/5 py-2.5 px-2 text-center">
                    <div className="text-lg font-bold">{num(24128)}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">с начала года · <span className="text-emerald-300">+3,4%</span> к АППГ</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-xs text-slate-400 mb-2">Лидеры недели, шт.</div>
            {LEADERS.map((r) => (
              <div key={r.name} className="py-1.5">
                <div className="flex items-center gap-2">
                  <span className={'text-xs flex-1 min-w-0 truncate ' + (r.mine ? 'text-orange-300 font-medium' : '')}>{r.name}</span>
                  <span className="text-xs text-zinc-300">{num(r.v)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800/60 overflow-hidden mt-1">
                  <div className={'h-full rounded-full ' + (r.mine ? 'bg-gradient-to-r from-orange-600 to-orange-400' : 'bg-zinc-600')} style={{ width: Math.round(r.v / MAX_REGION * 100) + '%' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-600 mt-4 mb-2 text-center">
        Источник: официальная статистика ЭПТС — регистрация новых легковых PC. Данные зашиты в сборку и обновляются вручную.
      </div>
    </div>
  );
}
