export const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

export const timeAgo = (d: string) => {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return 'только что';
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ч`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days} дн.`;
  return new Date(d).toLocaleDateString('ru-RU');
};

export const money = (n?: number | null) => (n == null ? '' : new Intl.NumberFormat('ru-RU').format(n) + ' ₽');

export const num = (n?: number | null) => (n == null ? '—' : n.toLocaleString('ru-RU'));
