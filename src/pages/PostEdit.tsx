import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { compressImage } from '../lib/compress';
import { useAuth } from '../App';
import type { Post, WorkItem } from '../lib/types';
import { money } from '../lib/utils';

const CAT_OPTIONS = [['service', 'ТО и сервис'], ['tuning', 'Тюнинг'], ['purchases', 'Покупки'], ['other', 'Разное']] as const;

function ItemsEditor({ label, items, onChange }: { label: string; items: WorkItem[]; onChange: (v: WorkItem[]) => void }) {
  return (
    <div>
      <span className="label">{label}</span>
      {items.map((it, i) => (
        <div key={i} className="flex gap-2 mb-2">
          <input className="input flex-1" placeholder="Название" value={it.name}
            onChange={(e) => { const c = [...items]; c[i] = { ...c[i], name: e.target.value }; onChange(c); }} />
          <input className="input w-24" type="number" placeholder="₽" value={it.cost ?? ''}
            onChange={(e) => { const c = [...items]; c[i] = { ...c[i], cost: e.target.value === '' ? undefined : Number(e.target.value) }; onChange(c); }} />
          <button className="px-2 text-slate-500" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button className="btn-ghost text-xs px-3 py-1.5" onClick={() => onChange([...items, { name: '' }])}>＋ Добавить</button>
    </div>
  );
}

export default function PostEdit() {
  const { postId, carId } = useParams();
  const navigate = useNavigate();
  const isNew = !postId;
  const { user } = useAuth();
  const isPromo = isNew && !carId && ['dealer', 'admin'].includes(user?.role || '');
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [form, setForm] = useState({ title: '', text: '', category: 'service', tags: '', hideCosts: false, mileage: '' });
  const [photoList, setPhotoList] = useState<string[]>([]);
  const [manual, setManual] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [parts, setParts] = useState<WorkItem[]>([]);
  const [total, setTotal] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (isNew) return;
    api.post(Number(postId)).then((p: Post) => {
      setPost(p);
      setForm({
        title: p.title, text: p.text, category: p.category,
        tags: p.tags.join(', '),
        hideCosts: p.hideCosts, mileage: p.mileage != null ? String(p.mileage) : '',
      });
      setPhotoList(p.photos || []);
      setWorks(p.works || []);
      setParts(p.parts || []);
      setTotal(p.totalCost != null ? String(p.totalCost) : '');
      setLoading(false);
    }).catch((e: any) => alert(e.message));
  }, [postId]);

  if (loading) return <div className="py-20 text-center text-slate-500">Загрузка…</div>;
  if (!isNew && !post) return <div className="py-20 text-center text-slate-500">Черновик не найден</div>;

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadingPhotos(true);
    try {
      const picked = Array.from(files).slice(0, 10 - photoList.length);
      const compressed = await Promise.all(picked.map((f) => compressImage(f)));
      const urls = await api.upload(compressed);
      setPhotoList((l) => [...l, ...urls].slice(0, 10));
    } catch (e: any) { alert(e.message); }
    setUploadingPhotos(false);
  };
  const addManual = () => {
    const v = manual.trim();
    if (!v) return;
    setPhotoList((l) => [...l, v].slice(0, 10));
    setManual('');
  };

  const sum = Number(total) || [...works, ...parts].reduce((s, x) => s + (Number(x.cost) || 0), 0) || null;

  const save = async () => {
    setSaving(true);
    const data = {
      title: form.title || 'Без названия',
      text: form.text,
      category: form.category,
      tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
      photos: photoList.filter(Boolean),
      mileage: form.mileage ? Number(form.mileage) : null,
      hideCosts: form.hideCosts,
      works, parts, totalCost: sum,
    };
    try {
      if (isNew) {
        const p = await api.createPost(carId ? { carId: Number(carId), ...data } : data);
        navigate(`/posts/${p.id}`);
      } else {
        await api.updatePost(Number(postId), data);
        const p = await api.publishPost(Number(postId));
        navigate(`/posts/${p.id}`);
      }
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  return (
    <div>
      <Link to="/garage" className="text-sm text-slate-400">← Конюшня</Link>
      {post?.status === 'draft_1c' && (
        <div className="card border-orange-500/40 bg-orange-500/10 p-3 mt-2">
          <div className="text-sm font-semibold text-orange-300">🔧 Черновик из 1С{post.orderNumber ? ` · заказ-наряд ${post.orderNumber}` : ''}</div>
          {post.visitDate && <div className="text-xs text-slate-300 mt-0.5">Дата визита: {new Date(post.visitDate).toLocaleDateString('ru-RU')}</div>}
        </div>
      )}
      <h1 className="text-xl font-bold mt-3 mb-4">{isPromo ? 'Пост от дилера' : isNew ? 'Новая запись в БЖ' : 'Оформить и опубликовать в БЖ'}</h1>

      <div className="space-y-4">
        <div><label className="label">Заголовок</label>
          <input className="input" placeholder="Например: ТО-5 и зимняя резина" value={form.title} onChange={(e) => set('title', e.target.value)} /></div>

        <div><label className="label">Категория</label>
          <div className="flex gap-2 flex-wrap">
            {CAT_OPTIONS.map(([k, l]) => (
              <button key={k} onClick={() => set('category', k)}
                className={'px-3 py-1.5 rounded-full text-sm border ' + (form.category === k ? 'bg-orange-500 border-orange-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300')}>
                {l}
              </button>
            ))}
          </div></div>

        <div><label className="label">Текст</label>
          <textarea className="input min-h-28" placeholder="Расскажите о визите, работах, впечатлениях…" value={form.text} onChange={(e) => set('text', e.target.value)} /></div>

        <div>
          <span className="label">Фотографии (до 10, сжимаются на устройстве)</span>
          <div className="flex flex-wrap gap-2 mt-1">
            {photoList.map((ph, i) => (
              <div key={i} className="relative">
                <div className="w-20 h-20 rounded-xl bg-slate-800 flex items-center justify-center overflow-hidden text-2xl">
                  {ph.startsWith('http') || ph.startsWith('/uploads')
                    ? <img src={ph} className="w-full h-full object-cover" alt="" />
                    : ph}
                </div>
                <button onClick={() => setPhotoList(photoList.filter((_, j) => j !== i))} className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-slate-700 text-xs leading-5">✕</button>
              </div>
            ))}
            {photoList.length < 10 && (
              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-700 flex items-center justify-center text-2xl text-slate-400 cursor-pointer">
                {uploadingPhotos ? '…' : '＋'}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
              </label>
            )}
          </div>
          <div className="flex gap-2 mt-2">
            <input className="input" placeholder="…или эмодзи/URL фото" value={manual} onChange={(e) => setManual(e.target.value)} />
            <button onClick={addManual} className="btn-ghost shrink-0">Добавить</button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">Пробег, км</label>
            <input className="input" type="number" value={form.mileage} onChange={(e) => set('mileage', e.target.value)} /></div>
          <div><label className="label">Теги (через запятую)</label>
            <input className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} /></div>
        </div>

        <ItemsEditor label="Работы" items={works} onChange={setWorks} />
        <ItemsEditor label="Запчасти" items={parts} onChange={setParts} />
        <div className="flex items-end gap-3">
          <div className="flex-1"><label className="label">Итоговая стоимость, ₽</label>
            <input className="input" type="number" placeholder={String(sum ?? '')} value={total} onChange={(e) => setTotal(e.target.value)} /></div>
          {sum != null && <div className="pb-2.5 text-emerald-400 text-sm font-medium">{money(sum)}</div>}
        </div>

        <label className="flex items-center gap-3 card p-3.5">
          <input type="checkbox" className="w-4 h-4 accent-orange-500" checked={form.hideCosts} onChange={(e) => set('hideCosts', e.target.checked)} />
          <span className="text-sm">Скрыть стоимость (в публичный БЖ попадут только названия работ)</span>
        </label>

        <button onClick={save} disabled={saving} className="btn-primary w-full">{saving ? 'Публикуем…' : '🚀 Опубликовать в БЖ'}</button>
      </div>
    </div>
  );
}
