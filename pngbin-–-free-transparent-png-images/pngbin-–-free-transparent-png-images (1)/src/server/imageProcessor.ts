import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp, { type Metadata } from 'sharp';

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const ORIGINALS_DIR = path.join(STORAGE_ROOT, 'originals');
export const THUMBNAILS_DIR = path.join(STORAGE_ROOT, 'thumbnails');
export const CATEGORY_THUMBS_DIR = path.join(STORAGE_ROOT, 'category-thumbs');
export const VECTORS_DIR = path.join(STORAGE_ROOT, 'vectors');
export const VECTOR_PREVIEWS_DIR = path.join(STORAGE_ROOT, 'vector-previews');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const RIFF_MAGIC = Buffer.from('RIFF');
const WEBP_MAGIC = Buffer.from('WEBP');

export function ensureStorageDirs(): void {
  for (const dir of [
    STORAGE_ROOT,
    ORIGINALS_DIR,
    THUMBNAILS_DIR,
    CATEGORY_THUMBS_DIR,
    VECTORS_DIR,
    VECTOR_PREVIEWS_DIR,
  ]) {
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
    .replace(/\.(png|cdr|ai|eps|svg|pdf|zip)$/i, '')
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

export type AllowedVectorFormat = 'CDR' | 'AI' | 'EPS' | 'SVG' | 'PDF' | 'ZIP';

export interface ProcessedVectorResult {
  filename: string;
  previewFilename: string;
  format: AllowedVectorFormat;
  filePath: string;
  previewPath: string;
  originalFilename: string;
  fileSize: number;
}

export function detectVectorFormat(filename: string): AllowedVectorFormat | null {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.cdr':
      return 'CDR';
    case '.ai':
      return 'AI';
    case '.eps':
      return 'EPS';
    case '.svg':
      return 'SVG';
    case '.pdf':
      return 'PDF';
    case '.zip':
      return 'ZIP';
    default:
      return null;
  }
}

function isExecutableBuffer(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  // Windows PE/MZ executable
  if (buffer[0] === 0x4d && buffer[1] === 0x5a) return true;
  // Linux ELF binary
  if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return true;
  }
  // Mach-O binary
  if (
    (buffer[0] === 0xfe && buffer[1] === 0xed && buffer[2] === 0xfa && (buffer[3] === 0xce || buffer[3] === 0xcf)) ||
    (buffer[0] === 0xcf && buffer[1] === 0xfa && buffer[2] === 0xed && buffer[3] === 0xfe)
  ) {
    return true;
  }
  // Shell script shebang
  if (buffer[0] === 0x23 && buffer[1] === 0x21) return true;
  return false;
}

export function sanitizeSvgContent(buffer: Buffer): Buffer {
  let svg = buffer.toString('utf8');
  svg = svg.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  svg = svg.replace(/<script\b[^>]*\/>/gi, '');
  svg = svg.replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '');
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/(href|xlink:href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1=$2#$2');
  return Buffer.from(svg, 'utf8');
}

function validateVectorBuffer(buffer: Buffer, format: AllowedVectorFormat): void {
  if (!buffer || buffer.length < 16) {
    throw new Error('Vector file is empty or too small to be valid.');
  }
  if (isExecutableBuffer(buffer)) {
    throw new Error('Executable or script binaries are rejected for security.');
  }

  const headUtf8 = buffer.subarray(0, Math.min(2048, buffer.length)).toString('utf8');

  if (format === 'CDR') {
    const isZip = buffer[0] === 0x50 && buffer[1] === 0x4b; // PK (CorelDRAW X4–2024)
    const isRiff = buffer.subarray(0, 4).equals(RIFF_MAGIC); // RIFF (CorelDRAW v3–X3)
    const isLegacyWl = buffer[0] === 0x57 && buffer[1] === 0x4c; // WL (CorelDRAW legacy)
    if (!isZip && !isRiff && !isLegacyWl) {
      throw new Error('Invalid .CDR file signature. Upload a valid CorelDRAW (.cdr) design file.');
    }
    return;
  }

  if (format === 'ZIP') {
    if (!(buffer[0] === 0x50 && buffer[1] === 0x4b)) {
      throw new Error('Invalid .ZIP archive signature.');
    }
    return;
  }

  if (format === 'PDF') {
    if (!headUtf8.includes('%PDF')) {
      throw new Error('Invalid .PDF file signature.');
    }
    return;
  }

  if (format === 'AI') {
    const isPdfBased = headUtf8.includes('%PDF');
    const isPsBased = headUtf8.includes('%!PS-Adobe');
    if (!isPdfBased && !isPsBased) {
      throw new Error('Invalid .AI file signature. Upload a valid Adobe Illustrator (.ai) file.');
    }
    return;
  }

  if (format === 'EPS') {
    const isPsBased = headUtf8.includes('%!PS-Adobe');
    const isDosBinaryEps =
      buffer[0] === 0xc5 && buffer[1] === 0xd0 && buffer[2] === 0xd3 && buffer[3] === 0xc6;
    if (!isPsBased && !isDosBinaryEps) {
      throw new Error('Invalid .EPS file signature.');
    }
    return;
  }

  if (format === 'SVG') {
    if (!/<svg\b/i.test(headUtf8) && !/<svg\b/i.test(buffer.toString('utf8'))) {
      throw new Error('Invalid .SVG file: missing <svg> root element.');
    }
  }
}

export async function processAndStoreVectorFile(
  vectorBuffer: Buffer,
  vectorOriginalName: string,
  previewBuffer?: Buffer,
  customSlug?: string
): Promise<ProcessedVectorResult> {
  ensureStorageDirs();

  const format = detectVectorFormat(vectorOriginalName);
  if (!format) {
    throw new Error('Unsupported vector format. Allowed: .cdr, .ai, .eps, .svg, .pdf, .zip.');
  }

  validateVectorBuffer(vectorBuffer, format);

  const finalVectorBuffer = format === 'SVG' ? sanitizeSvgContent(vectorBuffer) : vectorBuffer;

  if (format !== 'SVG' && (!previewBuffer || previewBuffer.length === 0)) {
    throw new Error(
      `Preview image (PNG, JPG, or WebP) is required when uploading .${format.toLowerCase()} files so visitors can see the design.`
    );
  }

  const baseSlug = sanitizeSlug(customSlug || vectorOriginalName);
  const uniqueSuffix = crypto.randomBytes(4).toString('hex');
  const ext = format.toLowerCase();
  const filename = `${baseSlug}-${uniqueSuffix}.${ext}`;
  const previewFilename = `${baseSlug}-${uniqueSuffix}.webp`;

  const vectorDest = resolveSafeAssetPath(VECTORS_DIR, filename);
  const previewDest = resolveSafeAssetPath(VECTOR_PREVIEWS_DIR, previewFilename);
  if (!vectorDest || !previewDest) {
    throw new Error('Invalid vector destination path.');
  }

  if (previewBuffer && previewBuffer.length > 0) {
    if (!hasSupportedImageMagicBytes(previewBuffer)) {
      throw new Error('Preview image must be a genuine PNG, JPG, or WebP image.');
    }
    await sharp(previewBuffer, { failOn: 'error' })
      .resize(720, 540, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(previewDest);
  } else {
    // Auto-render WebP preview directly from sanitized SVG
    await sharp(finalVectorBuffer, { density: 180 })
      .resize(720, 540, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(previewDest);
  }

  await fs.promises.writeFile(vectorDest, finalVectorBuffer);

  return {
    filename,
    previewFilename,
    format,
    filePath: `/assets/vectors/${filename}`,
    previewPath: `/assets/vector-previews/${previewFilename}`,
    originalFilename: path.basename(vectorOriginalName),
    fileSize: finalVectorBuffer.length,
  };
}

