export type ImageToolId =
  | 'bg-remover'
  | 'upscaler'
  | 'cropper'
  | 'splitter'
  | 'compressor'
  | 'resizer'
  | 'icon-pack'
  | 'converter'
  | 'webp-to-png'
  | 'png-to-webp'
  | 'png-to-avif'
  | 'avif-to-jpg';

export interface ImageToolDef {
  id: ImageToolId;
  slug: string;
  title: string;
  description: string;
  actionLabel: string;
}

export const IMAGE_TOOLS: ImageToolDef[] = [
  {
    id: 'bg-remover',
    slug: 'background-remover',
    title: 'Background Remover',
    description: 'Erase solid white, black, or colored backgrounds into transparent PNG.',
    actionLabel: 'Remove Background & Download PNG',
  },
  {
    id: 'upscaler',
    slug: 'image-upscaler',
    title: 'Image Upscaler',
    description: 'Upscale images 2× to 4× in seconds with crisp edge sharpening.',
    actionLabel: 'Upscale Image',
  },
  {
    id: 'resizer',
    slug: 'image-resizer',
    title: 'Image Resizer',
    description: 'Resize images to exact pixel dimensions with aspect ratio lock.',
    actionLabel: 'Resize Image',
  },
  {
    id: 'cropper',
    slug: 'image-cropper',
    title: 'Image Cropper',
    description: 'Crop images cleanly with preset or custom aspect ratios.',
    actionLabel: 'Crop & Download',
  },
  {
    id: 'compressor',
    slug: 'image-compressor',
    title: 'Image Compressor',
    description: 'Reduce image file size cleanly while preserving visual clarity.',
    actionLabel: 'Compress Image',
  },
  {
    id: 'splitter',
    slug: 'image-splitter',
    title: 'Image Splitter',
    description: 'Split images into grid tiles and download all pieces in a ZIP.',
    actionLabel: 'Split & Download ZIP',
  },
  {
    id: 'icon-pack',
    slug: 'icon-pack-zip',
    title: 'Icon Pack Exporter',
    description: 'Export multi-size PNG icons (64px to 1024px) in one ZIP bundle.',
    actionLabel: 'Download Icon Pack ZIP',
  },
  {
    id: 'converter',
    slug: 'image-converter',
    title: 'Image Converter',
    description: 'Convert between PNG, WEBP, JPG, and AVIF formats freely.',
    actionLabel: 'Convert Format',
  },
  {
    id: 'webp-to-png',
    slug: 'webp-to-png',
    title: 'WEBP to PNG',
    description: 'Convert WEBP files to lossless transparent PNG in seconds.',
    actionLabel: 'Convert to PNG',
  },
  {
    id: 'png-to-webp',
    slug: 'png-to-webp',
    title: 'PNG to WEBP',
    description: 'Convert transparent PNGs into lightweight WEBP graphics.',
    actionLabel: 'Convert to WEBP',
  },
  {
    id: 'png-to-avif',
    slug: 'png-to-avif',
    title: 'PNG to AVIF',
    description: 'Convert PNG images into modern high-efficiency AVIF format.',
    actionLabel: 'Convert to AVIF',
  },
  {
    id: 'avif-to-jpg',
    slug: 'avif-to-jpg',
    title: 'AVIF to JPG',
    description: 'Convert AVIF images to universally compatible JPG files.',
    actionLabel: 'Convert to JPG',
  },
];

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file in this browser.'));
    img.src = src;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality = 0.92
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export function applySharpenFilter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount = 0.35
): void {
  if (amount <= 0 || width < 3 || height < 3) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src.length);
  const center = 1 + 4 * amount;
  const side = -amount;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[idx] = src[idx];
        out[idx + 1] = src[idx + 1];
        out[idx + 2] = src[idx + 2];
        out[idx + 3] = src[idx + 3];
        continue;
      }

      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        out[idx + c] =
          src[idx + c] * center +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * side;
      }
      out[idx + 3] = src[idx + 3];
    }
  }

  ctx.putImageData(new ImageData(out, width, height), 0, 0);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function removeSolidBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    mode: 'flood' | 'global';
    targetHex: string | 'auto';
    tolerance: number;
    feather: number;
  }
): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Auto-detect target background color from top-left pixel
  const targetRgb: [number, number, number] =
    options.targetHex === 'auto'
      ? [data[0], data[1], data[2]]
      : hexToRgb(options.targetHex);

  const tol = Math.max(2, options.tolerance);
  const featherRange = Math.max(0, options.feather) * 14;
  const maxDist = tol + featherRange;

  const colorDist = (idx: number) => {
    const dr = data[idx] - targetRgb[0];
    const dg = data[idx + 1] - targetRgb[1];
    const db = data[idx + 2] - targetRgb[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  if (options.mode === 'global') {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const d = colorDist(i);
      if (d <= tol) {
        data[i + 3] = 0;
      } else if (featherRange > 0 && d < maxDist) {
        const factor = (d - tol) / featherRange;
        data[i + 3] = Math.round(data[i + 3] * factor);
      }
    }
  } else {
    // Flood-fill from all four borders so interior matching colors stay intact
    const total = width * height;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const pushIfEdgeMatch = (x: number, y: number) => {
      const p = y * width + x;
      if (visited[p]) return;
      const idx = p * 4;
      if (data[idx + 3] === 0 || colorDist(idx) <= maxDist) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < width; x++) {
      pushIfEdgeMatch(x, 0);
      pushIfEdgeMatch(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      pushIfEdgeMatch(0, y);
      pushIfEdgeMatch(width - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const idx = p * 4;
      const d = colorDist(idx);
      if (d <= tol) {
        data[idx + 3] = 0;
      } else if (featherRange > 0 && d < maxDist) {
        const factor = (d - tol) / featherRange;
        data[idx + 3] = Math.round(data[idx + 3] * factor);
      }

      const x = p % width;
      const y = (p - x) / width;

      if (x > 0) pushIfEdgeMatch(x - 1, y);
      if (x < width - 1) pushIfEdgeMatch(x + 1, y);
      if (y > 0) pushIfEdgeMatch(x, y - 1);
      if (y < height - 1) pushIfEdgeMatch(x, y + 1);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function extractDominantColors(img: HTMLImageElement, count = 5): string[] {
  const sampleSize = 64;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

  const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
  const buckets = new Map<string, { r: number; g: number; b: number; weight: number }>();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 100) continue;
    // Quantize into 24-step buckets to merge near-identical pixels cleanly
    const qr = Math.round(data[i] / 24) * 24;
    const qg = Math.round(data[i + 1] / 24) * 24;
    const qb = Math.round(data[i + 2] / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
      existing.weight += 1;
    } else {
      buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], weight: 1 });
    }
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
  const picked: Array<{ r: number; g: number; b: number; hex: string }> = [];

  for (const item of sorted) {
    const r = item.r / item.weight;
    const g = item.g / item.weight;
    const b = item.b / item.weight;
    const isDistinct = picked.every(
      (p) => Math.hypot(p.r - r, p.g - g, p.b - b) > 42
    );
    if (isDistinct) {
      picked.push({ r, g, b, hex: rgbToHex(r, g, b) });
      if (picked.length >= count) break;
    }
  }

  return picked.map((p) => p.hex);
}

export interface PngCustomizeOptions {
  tintEnabled: boolean;
  tintColor: string;
  shadowEnabled: boolean;
  shadowStrength: number;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;
}

export function renderCustomizedPngCanvas(
  img: HTMLImageElement,
  opts: PngCustomizeOptions
): HTMLCanvasElement {
  const pad = Math.max(
    opts.shadowEnabled ? Math.ceil(opts.shadowStrength * 1.8) + 12 : 0,
    opts.outlineEnabled ? opts.outlineWidth + 6 : 0
  );
  const w = img.naturalWidth + pad * 2;
  const h = img.naturalHeight + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Prepare subject layer (optionally tinted)
  const subjectCanvas = document.createElement('canvas');
  subjectCanvas.width = img.naturalWidth;
  subjectCanvas.height = img.naturalHeight;
  const sCtx = subjectCanvas.getContext('2d');
  if (!sCtx) return canvas;
  sCtx.drawImage(img, 0, 0);

  if (opts.tintEnabled) {
    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = opts.tintColor;
    sCtx.fillRect(0, 0, subjectCanvas.width, subjectCanvas.height);
    sCtx.globalCompositeOperation = 'source-over';
  }

  // Optional crisp sticker outline around transparent contour
  if (opts.outlineEnabled && opts.outlineWidth > 0) {
    const outlineMask = document.createElement('canvas');
    outlineMask.width = img.naturalWidth;
    outlineMask.height = img.naturalHeight;
    const omCtx = outlineMask.getContext('2d');
    if (omCtx) {
      omCtx.drawImage(img, 0, 0);
      omCtx.globalCompositeOperation = 'source-in';
      omCtx.fillStyle = opts.outlineColor;
      omCtx.fillRect(0, 0, outlineMask.width, outlineMask.height);

      const steps = 16;
      const r = opts.outlineWidth;
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        ctx.drawImage(
          outlineMask,
          pad + Math.cos(angle) * r,
          pad + Math.sin(angle) * r
        );
      }
    }
  }

  // Optional soft drop shadow
  if (opts.shadowEnabled && opts.shadowStrength > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.36)';
    ctx.shadowBlur = opts.shadowStrength;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(opts.shadowStrength * 0.35);
    ctx.drawImage(subjectCanvas, pad, pad);
    ctx.restore();
  } else {
    ctx.drawImage(subjectCanvas, pad, pad);
  }

  return canvas;
}

export async function generateMultiSizeIconPackZip(
  img: HTMLImageElement,
  baseName: string,
  sizes: number[]
): Promise<{ blob: Blob; count: number }> {
  const cleanSizes = Array.from(new Set(sizes)).filter((s) => s >= 16 && s <= 2048).sort((a, b) => a - b);
  const files: Array<{ name: string; data: Uint8Array }> = [];

  for (const size of cleanSizes) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;

    ctx.drawImage(img, dx, dy, drawW, drawH);
    const blob = await canvasToBlob(canvas, 'image/png');
    if (blob) {
      files.push({
        name: `${baseName}-${size}x${size}.png`,
        data: new Uint8Array(await blob.arrayBuffer()),
      });
    }
  }

  const zipBlob = createZipBlob(files);
  return { blob: zipBlob, count: files.length };
}

export async function copyPngBlobToClipboard(blob: Blob): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard image copy is not supported in this browser.');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

// Pure TypeScript uncompressed PKZIP builder (0 external deps, 100% browser-side)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlob(files: Array<{ name: string; data: Uint8Array }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const fileCrc = crc32(file.data);
    const size = file.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, fileCrc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, file.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, fileCrc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer),
    ...centralParts.map((u) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer),
    endRecord.buffer.slice(endRecord.byteOffset, endRecord.byteOffset + endRecord.byteLength) as ArrayBuffer,
  ];

  return new Blob(blobParts, { type: 'application/zip' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
