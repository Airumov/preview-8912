// Анализ рынка: официальная статистика ЭПТС (новые легковые PC), 49-я неделя 2026.
import { num } from '../lib/utils';

const PERIOD = '49-я неделя 2026 · 30.11 – 06.12.2026';

type Week = { w: number; v: number; tag?: string };
const WEEKS: Week[] = [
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

const pct = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%';

const Delta = ({ v }: { v: number }) => (
  <span className={'text-[10px] px-1.5 py-0.5 rounded-full whitespace-nowrap ' + (v >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300')}>
    {pct(v)}
  </span>
);

const fmtShare = (s: number | null) => (s == null ? '—' : s.toFixed(1).replace('.', ',') + '%');

export default function Analytics() {
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-xl font-bold">Анализ рынка</h1>
        <div className="text-xs text-slate-400 mt-0.5">Официальная статистика ЭПТС · новые легковые PC · {PERIOD}</div>
      </div>

      {/* KPI по РФ */}
      <div className="grid grid-cols-2 gap-2">
        <div className="card p-3.5">
          <div className="text-[11px] text-slate-400">Продажи за неделю · РФ</div>
          <div className="text-2xl font-bold mt-1 leading-tight">{num(29795)} <span className="text-sm font-normal text-slate-400">шт.</span></div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <Delta v={3.8} />
            <Delta v={-17.3} />
          </div>
          <div className="text-[10px] text-slate-500 mt-1.5">к 48-й неделе · к АППГ</div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-slate-400">С начала года · РФ</div>
          <div className="text-2xl font-bold mt-1 leading-tight">{num(1250271)} <span className="text-sm font-normal text-slate-400">шт.</span></div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <Delta v={1.9} />
          </div>
          <div className="text-[10px] text-slate-500 mt-1.5">к АППГ</div>
        </div>
      </div>

      {/* Динамика по неделям */}
      <div className="card mt-3 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-semibold">Динамика по неделям</div>
          <span className="text-[11px] text-emerald-300">📈 рост 2 недели подряд</span>
        </div>
        <div className="space-y-2">
          {WEEKS.map((w) => (
            <div key={w.w} className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 w-8 shrink-0">{w.w}-я</span>
              <div className="flex-1 h-5 rounded-md bg-slate-800/60 overflow-hidden">
                <div
                  className={'h-full rounded-md ' + (w.w === 49 ? 'bg-gradient-to-r from-orange-500 to-amber-400' : 'bg-sky-500/50')}
                  style={{ width: Math.round((w.v / MAX_WEEK) * 100) + '%' }}
                />
              </div>
              <span className="text-xs w-24 text-right shrink-0 whitespace-nowrap">
                {num(w.v)}
                {w.tag && <span className="text-[10px] text-slate-500 ml-1">· {w.tag}</span>}
              </span>
            </div>
          ))}
        </div>
        <div className="text-[10px] text-slate-500 mt-2.5">
          Максимум года — 40-я неделя ({num(33191)} шт.), минимум — 47-я ({num(24801)} шт.); далее две недели уверенного роста.
        </div>
      </div>

      {/* ТОП-10 марок */}
      <div className="card mt-3 p-4">
        <div className="text-sm font-semibold mb-1">ТОП-10 марок недели</div>
        <div>
          {BRANDS.map((b, i) => (
            <div key={b.name} className="flex items-center gap-2 py-1.5 border-b border-slate-800 last:border-0">
              <span className={'text-[11px] w-4 text-right shrink-0 ' + (i < 3 ? 'text-amber-300 font-bold' : 'text-slate-500')}>{i + 1}</span>
              <span className="text-xs font-medium flex-1 min-w-0 truncate">{b.name}</span>
              <span className="text-xs text-slate-300 w-12 text-right shrink-0">{num(b.v)}</span>
              <span className="text-[10px] text-slate-500 w-9 text-right shrink-0">{fmtShare(b.share)}</span>
              <span className="w-11 flex justify-end shrink-0">{b.delta != null && <Delta v={b.delta} />}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ТОП-5 моделей */}
      <div className="card mt-3 p-4">
        <div className="text-sm font-semibold mb-1">ТОП-5 моделей недели</div>
        <div>
          {MODELS.map((m, i) => (
            <div key={m.name} className="flex items-center gap-2 py-1.5 border-b border-slate-800 last:border-0">
              <span className="text-[11px] w-4 text-right shrink-0 text-amber-300 font-bold">{i + 1}</span>
              <span className="text-sm flex-1 min-w-0 truncate">{m.name}</span>
              <span className="text-xs text-slate-300 shrink-0">{num(m.v)} шт.</span>
              <span className="w-11 flex justify-end shrink-0">{m.delta != null && <Delta v={m.delta} />}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Пермский край */}
      <div className="card mt-3 p-4 border border-orange-500/40">
        <div className="flex items-center gap-2 mb-2.5">
          <span className="text-sm font-semibold text-orange-300">Пермский край</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-300">12-е место в РФ</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[96px] rounded-xl bg-slate-800/50 py-2.5 px-2 text-center">
            <div className="text-lg font-bold">{num(575)}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">за неделю · <span className="text-emerald-300">+4,0%</span> к 48-й</div>
          </div>
          <div className="flex-1 min-w-[96px] rounded-xl bg-slate-800/50 py-2.5 px-2 text-center">
            <div className="text-lg font-bold">1,93%</div>
            <div className="text-[10px] text-slate-400 mt-0.5">доля рынка РФ</div>
          </div>
          <div className="flex-1 min-w-[96px] rounded-xl bg-slate-800/50 py-2.5 px-2 text-center">
            <div className="text-lg font-bold">{num(24128)}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">с начала года · <span className="text-emerald-300">+3,4%</span> к АППГ</div>
          </div>
        </div>
      </div>

      {/* Лидеры недели */}
      <div className="card mt-3 p-4">
        <div className="text-sm font-semibold mb-3">Лидеры недели, шт.</div>
        <div className="space-y-2">
          {LEADERS.map((r) => (
            <div key={r.name} className="flex items-center gap-2">
              <span className={'text-xs w-36 shrink-0 truncate ' + (r.mine ? 'text-orange-300 font-medium' : 'text-slate-300')}>{r.name}</span>
              <div className="flex-1 h-4 rounded-md bg-slate-800/60 overflow-hidden">
                <div
                  className={'h-full rounded-md ' + (r.mine ? 'bg-gradient-to-r from-orange-500 to-amber-400' : 'bg-sky-500/50')}
                  style={{ width: Math.round((r.v / MAX_REGION) * 100) + '%' }}
                />
              </div>
              <span className="text-xs w-12 text-right shrink-0">{num(r.v)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="text-[11px] text-slate-600 mt-4 mb-2 text-center">
        Источник: официальная статистика ЭПТС — регистрация новых легковых PC. Данные зашиты в сборку и обновляются вручную.
      </div>
    </div>
  );
}
