// Единая работа с фото: проверка «это картинка» и миниатюра авто.
// Картинкой считаем http(s), /uploads/... и data:URL (в т.ч. встроенные SVG-заглушки демо-режима).
export const isImgUrl = (s?: string | null): boolean =>
  !!s && (s.startsWith('http') || s.startsWith('/') || s.startsWith('data:'));

export function CarPhoto({
  url,
  fallback = '🚗',
  className = 'w-14 h-14 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-3xl shrink-0',
}: {
  url?: string | null;
  fallback?: string;
  className?: string;
}) {
  return isImgUrl(url) ? (
    <img src={url || ''} alt="" className={className + ' object-cover'} />
  ) : (
    <div className={className}>{url || fallback}</div>
  );
}
