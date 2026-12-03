import { PngImage } from '../types.ts';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${idx === 0 ? value : value.toFixed(1)} ${units[idx]}`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num || 0);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\.(png|cdr|ai|eps|svg|pdf|zip)$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140) || 'pngbin-asset';
}

export function isImageVisibleToPublic(image: PngImage): boolean {
  if (image.status === 'published') return true;
  if (image.status === 'scheduled' && image.scheduledAt) {
    return image.scheduledAt.getTime() <= Date.now();
  }
  return false;
}

export function parseTagsInput(raw: string): string[] {
  const cleaned = raw
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0 && t.length <= 40);
  return Array.from(new Set(cleaned)).slice(0, 20);
}

export function getClientFingerprint(): string {
  const key = 'pngbin_client_fp';
  try {
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing = `fp_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `fp_${Date.now().toString(36)}`;
  }
}
