import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp, { type Metadata } from 'sharp';

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const ORIGINALS_DIR = path.join(STORAGE_ROOT, 'originals');
export const THUMBNAILS_DIR = path.join(STORAGE_ROOT, 'thumbnails');
export const CATEGORY_THUMBS_DIR = path.join(STORAGE_ROOT, 'category-thumbs');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const RIFF_MAGIC = Buffer.from('RIFF');
const WEBP_MAGIC = Buffer.from('WEBP');

export function ensureStorageDirs(): void {
  for (const dir of [STORAGE_ROOT, ORIGINALS_DIR, THUMBNAILS_DIR, CATEGORY_THUMBS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function resolveSafeAssetPath(baseDir: string, filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  const cleanName = path.basename(filename);
  if (cleanName !== filename || !/^[a-zA-Z0-9_\-\.]+$/.test(cleanName)) {
    return null;
  }
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function hasPngMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 24) return false;
  return buffer.subarray(0, 8).equals(PNG_MAGIC);
}

export function hasSupportedImageMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 12) return false;
  if (hasPngMagicBytes(buffer)) return true;
  if (buffer.subarray(0, 3).equals(JPEG_MAGIC)) return true;
  if (buffer.subarray(0, 4).equals(RIFF_MAGIC) && buffer.subarray(8, 12).equals(WEBP_MAGIC)) {
    return true;
  }
  return false;
}

export function sanitizeSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/\.png$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return base || 'transparent-png';
}

export interface ProcessedPngResult {
  filename: string;
  thumbnailFilename: string;
  imagePath: string;
  thumbnailPath: string;
  width: number;
  height: number;
  fileSize: number;
  fileType: string;
  hasAlpha: boolean;
}

export async function processAndStorePng(
  buffer: Buffer,
  originalName: string,
  customSlug?: string,
  requireAlpha = false
): Promise<ProcessedPngResult> {
  ensureStorageDirs();

  if (!hasPngMagicBytes(buffer)) {
    throw new Error('Invalid PNG file signature. Only genuine PNG files are accepted.');
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer, { failOn: 'error' }).metadata();
  } catch {
    throw new Error('Corrupted or unreadable PNG image file.');
  }

  if (metadata.format !== 'png' || !metadata.width || !metadata.height) {
    throw new Error('File content is not a valid PNG image.');
  }

  const hasAlpha = Boolean(metadata.hasAlpha || metadata.channels === 4 || metadata.channels === 2);
  if (requireAlpha && !hasAlpha) {
    throw new Error('PNG must contain a transparent alpha channel.');
  }

  const baseSlug = sanitizeSlug(customSlug || originalName);
  const uniqueSuffix = crypto.randomBytes(4).toString('hex');
  const filename = `${baseSlug}-${uniqueSuffix}.png`;
  const thumbnailFilename = `${baseSlug}-${uniqueSuffix}.webp`;

  const originalDest = resolveSafeAssetPath(ORIGINALS_DIR, filename);
  const thumbDest = resolveSafeAssetPath(THUMBNAILS_DIR, thumbnailFilename);
  if (!originalDest || !thumbDest) {
    throw new Error('Invalid destination path.');
  }

  // Preserve original PNG untouched (100% lossless quality & transparency)
  await fs.promises.writeFile(originalDest, buffer);

  // Generate optimized transparent WebP thumbnail for fast grid rendering
  await sharp(buffer)
    .resize(520, 520, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 95, effort: 4 })
    .toFile(thumbDest);

  return {
    filename,
    thumbnailFilename,
    imagePath: `/assets/originals/${filename}`,
    thumbnailPath: `/assets/thumbnails/${thumbnailFilename}`,
    width: metadata.width,
    height: metadata.height,
    fileSize: buffer.length,
    fileType: 'image/png',
    hasAlpha,
  };
}

export async function processAndStoreCategoryThumbnail(
  buffer: Buffer,
  slugInput: string
): Promise<string> {
  ensureStorageDirs();

  if (!hasSupportedImageMagicBytes(buffer)) {
    throw new Error('Unsupported image format. Upload PNG, WebP, or JPG.');
  }

  const slug = sanitizeSlug(slugInput);
  const filename = `${slug}-${crypto.randomBytes(3).toString('hex')}.webp`;
  const dest = resolveSafeAssetPath(CATEGORY_THUMBS_DIR, filename);
  if (!dest) {
    throw new Error('Invalid category thumbnail path.');
  }

  await sharp(buffer, { failOn: 'error' })
    .resize(360, 270, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 95 })
    .toFile(dest);

  return `/assets/category-thumbs/${filename}`;
}
