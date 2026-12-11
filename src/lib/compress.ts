// Сжатие фото на клиенте: max 1600px по длинной стороне, JPEG/WebP ~0.8.
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Можно загружать только изображения');
  if (file.type === 'image/gif') return file;

  let source: any;
  let width: number, height: number;
  if ('createImageBitmap' in window) {
    source = await createImageBitmap(file);
    width = source.width; height = source.height;
  } else {
    source = new Image();
    source.src = URL.createObjectURL(file);
    await source.decode();
    width = source.naturalWidth; height = source.naturalHeight;
  }

  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.round(width * scale), hgt = Math.round(height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = hgt;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, w, hgt);
  if (source.close) source.close();

  let blob: Blob | null = null;
  const type = canvas.toDataURL('image/webp', quality).startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  await new Promise<void>((resolve) => canvas.toBlob((b) => { blob = b; resolve(); }, type, quality));
  if (!blob || blob.size >= file.size) return file;

  const ext = type === 'image/webp' ? '.webp' : '.jpg';
  return new File([blob], file.name.replace(/\.\w+$/, '') + ext, { type });
}
