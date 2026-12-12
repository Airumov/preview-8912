import { useState } from 'react';
import { isDemo } from '../lib/api';
import { demoPhoto } from '../lib/demo';

// Единая работа с фото: проверка «это картинка» и миниатюра авто.
// Картинкой считаем http(s), /uploads/... и data:URL (в т.ч. встроенные SVG-заглушки демо-режима).
export const isImgUrl = (s?: string | null): boolean =>
  !!s && (s.startsWith('http') || s.startsWith('/') || s.startsWith('data:'));

// В демо-режиме (GitHub Pages) пути /uploads/... и прочие относительные пути не резолвятся —
// подменяем их встроенной SVG-заглушкой, чтобы в ленте не было битых иконок.
const resolvePhoto = (photo: string): string =>
  /^(https?:|data:)/.test(photo) ? photo : isDemo() ? demoPhoto('fallback:' + photo) : photo;

const EMOJI_FALLBACK = 'w-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900';

export function Cover({ photo, className = 'h-40' }: { photo?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!photo) return null;
  if (!isImgUrl(photo))
    return <div className={'w-full flex items-center justify-center text-6xl bg-gradient-to-br from-zinc-800 to-zinc-900 ' + className}>{photo}</div>;
  if (broken) return <div className={EMOJI_FALLBACK + ' text-6xl ' + className}>🚗</div>;
  return <img src={resolvePhoto(photo)} onError={() => setBroken(true)} alt="" className={'w-full object-cover ' + className} />;
}

export function PostPhoto({ photo, className = '' }: { photo?: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!photo) return null;
  if (!isImgUrl(photo))
    return <div className={'h-44 w-full flex items-center justify-center text-7xl bg-gradient-to-br from-slate-800 to-slate-900 ' + className}>{photo}</div>;
  if (broken) return <div className={'h-44 w-full flex items-center justify-center text-7xl bg-gradient-to-br from-slate-800 to-slate-900 ' + className}>🚗</div>;
  return <img src={resolvePhoto(photo)} onError={() => setBroken(true)} alt="" className={'w-full object-cover ' + className} />;
}

export function CarPhoto({
  url,
  fallback = '🚗',
  className = 'w-14 h-14 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-3xl shrink-0',
}: {
  url?: string | null;
  fallback?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (!isImgUrl(url)) return <div className={className}>{url || fallback}</div>;
  if (broken) return <div className={className}>{fallback}</div>;
  return <img src={resolvePhoto(url || '')} onError={() => setBroken(true)} alt="" className={className + ' object-cover'} />;
}
