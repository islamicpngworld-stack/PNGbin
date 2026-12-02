import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Crop,
  Download,
  Eraser,
  FileImage,
  Grid2x2,
  Lock,
  Maximize2,
  Minimize2,
  Package,
  RefreshCw,
  Scaling,
  Unlock,
  Upload,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import {
  IMAGE_TOOLS,
  ImageToolId,
  applySharpenFilter,
  canvasToBlob,
  createZipBlob,
  generateMultiSizeIconPackZip,
  loadHtmlImage,
  removeSolidBackground,
  triggerBlobDownload,
} from '../lib/imageTools.ts';
import { formatBytes } from '../lib/utils.ts';
import { SeoHead } from '../components/SeoHead.tsx';

type OutputFormat = 'png' | 'webp' | 'jpeg' | 'avif';

const FORMAT_MIME: Record<OutputFormat, string> = {
  png: 'image/png',
  webp: 'image/webp',
  jpeg: 'image/jpeg',
  avif: 'image/avif',
};

export const ImageToolsPage: React.FC = () => {
  const { toolSlug } = useParams<{ toolSlug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { publicImages } = useCatalog();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadedFromQueryRef = useRef<string>('');

  const querySrc = searchParams.get('src') || '';
  const queryName = searchParams.get('name') || '';
  const queryBack = searchParams.get('back') || '';

  const isSafeSameOriginAsset = useMemo(
    () =>
      Boolean(querySrc) &&
      querySrc.startsWith('/assets/') &&
      !querySrc.includes('..') &&
      !querySrc.startsWith('//'),
    [querySrc]
  );

  const safeBackPath = useMemo(
    () =>
      queryBack && queryBack.startsWith('/') && !queryBack.startsWith('//')
        ? queryBack
        : '',
    [queryBack]
  );

  const activeTool = useMemo(
    () => IMAGE_TOOLS.find((t) => t.slug === toolSlug) || IMAGE_TOOLS[0],
    [toolSlug]
  );

  // Source image state
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [sourceName, setSourceName] = useState<string>('sample-image');
  const [sourceSize, setSourceSize] = useState<number>(0);
  const [origWidth, setOrigWidth] = useState<number>(0);
  const [origHeight, setOrigHeight] = useState<number>(0);

  // Tool options state
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 3 | 4>(2);
  const [upscaleSharpen, setUpscaleSharpen] = useState<boolean>(true);

  const [cropAspect, setCropAspect] = useState<'free' | '1:1' | '16:9' | '4:3' | '3:2'>('free');
  const [cropX, setCropX] = useState<number>(10);
  const [cropY, setCropY] = useState<number>(10);
  const [cropW, setCropW] = useState<number>(80);
  const [cropH, setCropH] = useState<number>(80);

  const [splitCols, setSplitCols] = useState<number>(2);
  const [splitRows, setSplitRows] = useState<number>(2);

  const [compressFormat, setCompressFormat] = useState<'webp' | 'jpeg' | 'png'>('webp');
  const [quality, setQuality] = useState<number>(80);

  const [resizeWidth, setResizeWidth] = useState<number>(1024);
  const [resizeHeight, setResizeHeight] = useState<number>(1024);
  const [lockAspect, setLockAspect] = useState<boolean>(true);

  const [targetFormat, setTargetFormat] = useState<OutputFormat>('png');
  const [jpgFillColor, setJpgFillColor] = useState<string>('#ffffff');

  // Background Remover state
  const [bgMode, setBgMode] = useState<'flood' | 'global'>('flood');
  const [bgTarget, setBgTarget] = useState<'auto' | '#FFFFFF' | '#000000' | '#00FF00' | 'custom'>('auto');
  const [bgCustomColor, setBgCustomColor] = useState<string>('#ffffff');
  const [bgTolerance, setBgTolerance] = useState<number>(32);
  const [bgFeather, setBgFeather] = useState<number>(1);
  const [bgPreviewUrl, setBgPreviewUrl] = useState<string>('');
  const [bgShowOriginal, setBgShowOriginal] = useState<boolean>(false);

  // Icon Pack ZIP Exporter state
  const [iconSizes, setIconSizes] = useState<number[]>([64, 128, 256, 512, 1024]);

  const [processing, setProcessing] = useState<boolean>(false);
  const [resultInfo, setResultInfo] = useState<{
    size: number;
    width: number;
    height: number;
    label: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Sync default output format based on tool
  useEffect(() => {
    setResultInfo(null);
    setErrorMsg(null);
    if (activeTool.id === 'webp-to-png') setTargetFormat('png');
    else if (activeTool.id === 'png-to-webp') setTargetFormat('webp');
    else if (activeTool.id === 'png-to-avif') setTargetFormat('avif');
    else if (activeTool.id === 'avif-to-jpg') setTargetFormat('jpeg');
    else if (activeTool.id === 'converter') setTargetFormat('png');
  }, [activeTool.id]);

  // Live preview for Background Remover (downscaled smoothly to max 720px for instant slider feedback)
  useEffect(() => {
    if (activeTool.id !== 'bg-remover' || !sourceUrl) {
      setBgPreviewUrl((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return '';
      });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const img = await loadHtmlImage(sourceUrl);
        if (cancelled) return;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        removeSolidBackground(ctx, w, h, {
          mode: bgMode,
          targetHex: bgTarget === 'custom' ? bgCustomColor : bgTarget,
          tolerance: bgTolerance,
          feather: bgFeather,
        });
        const blob = await canvasToBlob(canvas, 'image/png');
        if (!blob || cancelled) return;
        const nextUrl = URL.createObjectURL(blob);
        setBgPreviewUrl((prev) => {
          if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      } catch {
        // Ignore transient preview errors
      }
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTool.id, sourceUrl, bgMode, bgTarget, bgCustomColor, bgTolerance, bgFeather]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(sourceUrl);
      }
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (bgPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(bgPreviewUrl);
      }
    };
  }, [bgPreviewUrl]);

  const loadFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    setResultInfo(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, WEBP, JPG, AVIF, or SVG).');
      return;
    }

    const objUrl = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(objUrl);
      setSourceUrl((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return objUrl;
      });
      setSourceName(file.name.replace(/\.[^.]+$/, '') || 'image');
      setSourceSize(file.size);
      setOrigWidth(img.naturalWidth);
      setOrigHeight(img.naturalHeight);
      setResizeWidth(img.naturalWidth);
      setResizeHeight(img.naturalHeight);
      setCropX(5);
      setCropY(5);
      setCropW(90);
      setCropH(90);
    } catch (err) {
      URL.revokeObjectURL(objUrl);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load image.');
    }
  }, []);

  // Automatically load PNG passed from a PNG detail page (?src=/assets/...)
  useEffect(() => {
    if (!isSafeSameOriginAsset || loadedFromQueryRef.current === querySrc) return;
    loadedFromQueryRef.current = querySrc;

    fetch(querySrc)
      .then((res) => {
        if (!res.ok) throw new Error('Could not load selected PNG.');
        return res.blob();
      })
      .then((blob) => {
        const cleanName = (queryName || 'pngbin-asset').replace(/[^a-zA-Z0-9._-]/g, '-');
        const file = new File([blob], `${cleanName}.png`, {
          type: blob.type || 'image/png',
        });
        return loadFile(file);
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to preload PNG.');
      });
  }, [isSafeSameOriginAsset, querySrc, queryName, loadFile]);

  const loadSampleFromCatalog = async () => {
    const sample = publicImages[0];
    if (!sample) return;
    setErrorMsg(null);
    setResultInfo(null);
    try {
      const res = await fetch(sample.imagePath);
      const blob = await res.blob();
      const file = new File([blob], `${sample.slug}.png`, { type: 'image/png' });
      await loadFile(file);
    } catch {
      setErrorMsg('Could not load sample PNG.');
    }
  };

  const handleAspectChange = (preset: typeof cropAspect) => {
    setCropAspect(preset);
    if (preset === 'free' || !origWidth || !origHeight) return;
    const [rw, rh] = preset.split(':').map(Number);
    const targetRatio = rw / rh;
    const imgRatio = origWidth / origHeight;
    let nextW = 80;
    let nextH = (nextW * imgRatio) / targetRatio;
    if (nextH > 90) {
      nextH = 80;
      nextW = (nextH * targetRatio) / imgRatio;
    }
    setCropW(Math.round(nextW));
    setCropH(Math.round(nextH));
    setCropX(Math.round((100 - nextW) / 2));
    setCropY(Math.round((100 - nextH) / 2));
  };

  const handleResizeWidthChange = (val: number) => {
    const clean = Math.max(1, Math.min(8000, val || 1));
    setResizeWidth(clean);
    if (lockAspect && origWidth > 0) {
      setResizeHeight(Math.max(1, Math.round((clean * origHeight) / origWidth)));
    }
  };

  const handleResizeHeightChange = (val: number) => {
    const clean = Math.max(1, Math.min(8000, val || 1));
    setResizeHeight(clean);
    if (lockAspect && origHeight > 0) {
      setResizeWidth(Math.max(1, Math.round((clean * origWidth) / origHeight)));
    }
  };

  const handleProcessAndDownload = async () => {
    if (!sourceUrl) return;
    setProcessing(true);
    setErrorMsg(null);

    try {
      const img = await loadHtmlImage(sourceUrl);

      if (activeTool.id === 'splitter') {
        const tileW = Math.max(1, Math.floor(img.naturalWidth / splitCols));
        const tileH = Math.max(1, Math.floor(img.naturalHeight / splitRows));
        const zipFiles: Array<{ name: string; data: Uint8Array }> = [];

        const canvas = document.createElement('canvas');
        canvas.width = tileW;
        canvas.height = tileH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');

        for (let r = 0; r < splitRows; r++) {
          for (let c = 0; c < splitCols; c++) {
            ctx.clearRect(0, 0, tileW, tileH);
            ctx.drawImage(img, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
            const blob = await canvasToBlob(canvas, 'image/png');
            if (blob) {
              const buf = new Uint8Array(await blob.arrayBuffer());
              zipFiles.push({
                name: `${sourceName}_r${r + 1}_c${c + 1}.png`,
                data: buf,
              });
            }
          }
        }

        const zipBlob = createZipBlob(zipFiles);
        triggerBlobDownload(zipBlob, `${sourceName}_split_${splitRows}x${splitCols}.zip`);
        setResultInfo({
          size: zipBlob.size,
          width: tileW,
          height: tileH,
          label: `${zipFiles.length} tiles packaged in ZIP (${tileW}×${tileH} px each)`,
        });
        return;
      }

      if (activeTool.id === 'icon-pack') {
        if (iconSizes.length === 0) {
          throw new Error('Select at least one icon dimension to export.');
        }
        const { blob: zipBlob, count } = await generateMultiSizeIconPackZip(
          img,
          sourceName,
          iconSizes
        );
        triggerBlobDownload(zipBlob, `${sourceName}_icon_pack.zip`);
        setResultInfo({
          size: zipBlob.size,
          width: Math.max(...iconSizes),
          height: Math.max(...iconSizes),
          label: `Packaged ${count} transparent PNG icon sizes into ZIP`,
        });
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      let outFmt: OutputFormat = 'png';
      let outQuality = 0.92;
      let suffix: string = activeTool.id;

      if (activeTool.id === 'bg-remover') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        removeSolidBackground(ctx, canvas.width, canvas.height, {
          mode: bgMode,
          targetHex: bgTarget === 'custom' ? bgCustomColor : bgTarget,
          tolerance: bgTolerance,
          feather: bgFeather,
        });
        outFmt = 'png';
        suffix = 'transparent';
      } else if (activeTool.id === 'upscaler') {
        const w = Math.min(6000, img.naturalWidth * upscaleFactor);
        const h = Math.min(6000, img.naturalHeight * upscaleFactor);
        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        if (upscaleSharpen) {
          applySharpenFilter(ctx, w, h, 0.3);
        }
        outFmt = 'png';
        suffix = `upscaled-${upscaleFactor}x`;
      } else if (activeTool.id === 'cropper') {
        const sx = Math.round((cropX / 100) * img.naturalWidth);
        const sy = Math.round((cropY / 100) * img.naturalHeight);
        const sw = Math.max(1, Math.round((cropW / 100) * img.naturalWidth));
        const sh = Math.max(1, Math.round((cropH / 100) * img.naturalHeight));
        canvas.width = sw;
        canvas.height = sh;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        outFmt = 'png';
        suffix = 'cropped';
      } else if (activeTool.id === 'resizer') {
        canvas.width = resizeWidth;
        canvas.height = resizeHeight;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, resizeWidth, resizeHeight);
        outFmt = 'png';
        suffix = `${resizeWidth}x${resizeHeight}`;
      } else if (activeTool.id === 'compressor') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (compressFormat === 'jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        outFmt = compressFormat;
        outQuality = quality / 100;
        suffix = 'compressed';
      } else {
        // Converter tools (converter, webp-to-png, png-to-webp, png-to-avif, avif-to-jpg)
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (targetFormat === 'jpeg') {
          ctx.fillStyle = jpgFillColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        outFmt = targetFormat;
        outQuality = targetFormat === 'png' ? 1 : 0.92;
        suffix = 'converted';
      }

      const mime = FORMAT_MIME[outFmt];
      const blob = await canvasToBlob(canvas, mime, outQuality);
      if (!blob) {
        throw new Error(`Exporting ${outFmt.toUpperCase()} is not supported by this browser.`);
      }

      // Check if browser silently fell back to PNG when requesting AVIF
      if (outFmt === 'avif' && blob.type !== 'image/avif') {
        throw new Error(
          'This browser cannot encode AVIF natively yet. Try PNG to WEBP instead for instant high compression.'
        );
      }

      const ext = outFmt === 'jpeg' ? 'jpg' : outFmt;
      triggerBlobDownload(blob, `${sourceName}_${suffix}.${ext}`);
      setResultInfo({
        size: blob.size,
        width: canvas.width,
        height: canvas.height,
        label: `Downloaded ${ext.toUpperCase()} (${canvas.width}×${canvas.height} px)`,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const getToolIcon = (id: ImageToolId) => {
    switch (id) {
      case 'bg-remover':
        return <Eraser className="w-4 h-4" />;
      case 'upscaler':
        return <Maximize2 className="w-4 h-4" />;
      case 'cropper':
        return <Crop className="w-4 h-4" />;
      case 'splitter':
        return <Grid2x2 className="w-4 h-4" />;
      case 'compressor':
        return <Minimize2 className="w-4 h-4" />;
      case 'resizer':
        return <Scaling className="w-4 h-4" />;
      case 'icon-pack':
        return <Package className="w-4 h-4" />;
      default:
        return <RefreshCw className="w-4 h-4" />;
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const toolJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${activeTool.title} – PNGbin`,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'All',
      url: `${origin}/tools/${activeTool.slug}`,
      description: activeTool.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        { '@type': 'ListItem', position: 2, name: 'Image Tools', item: `${origin}/tools` },
        {
          '@type': 'ListItem',
          position: 3,
          name: activeTool.title,
          item: `${origin}/tools/${activeTool.slug}`,
        },
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SeoHead
        title={`${activeTool.title} – Free Online Browser Tool | PNGbin`}
        description={`${activeTool.description} Run 100% locally in your browser for free with zero upload limits on PNGbin.com.`}
        canonicalPath={`/tools/${activeTool.slug}`}
        keywords={`${activeTool.title.toLowerCase()}, free png editor, online image tool, pngbin`}
        jsonLd={toolJsonLd}
      />

      {/* Breadcrumb & Header */}
      <div className="mb-8 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <Link to="/" className="hover:text-blue-600">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/tools" className="hover:text-blue-600">Image Tools</Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-medium">{activeTool.title}</span>
          </div>
          {safeBackPath && (
            <Link
              to={safeBackPath}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to PNG Page
            </Link>
          )}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {activeTool.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
          {activeTool.description} Processed 100% inside your browser—free, instant, and completely private.
        </p>
      </div>

      {/* Horizontal Tool Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
        {IMAGE_TOOLS.map((tool) => {
          const isSelected = tool.id === activeTool.id;
          const preservedSearch = searchParams.toString();
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() =>
                navigate(`/tools/${tool.slug}${preservedSearch ? `?${preservedSearch}` : ''}`)
              }
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {getToolIcon(tool.id)}
              {tool.title}
            </button>
          );
        })}
      </div>

      {/* Main Tool Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Preview / Upload Canvas */}
        <div className="lg:col-span-7">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFile(f);
              e.target.value = '';
            }}
          />

          {!sourceUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void loadFile(f);
              }}
              className={`border-2 border-dashed rounded-2xl p-10 sm:p-14 text-center transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/60'
                  : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
              }`}
            >
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Upload className="w-7 h-7" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Drop an image here to start
              </h2>
              <p className="text-sm text-slate-600 mt-1 mb-6 max-w-md mx-auto">
                Supports transparent PNG, WEBP, JPG, and AVIF. Nothing leaves your device.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  <FileImage className="w-4 h-4" />
                  Select Image File
                </button>
                {publicImages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void loadSampleFromCatalog()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Try with Sample PNG
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-4">
                <div className="text-xs text-slate-600 truncate">
                  <span className="font-semibold text-slate-900">{sourceName}</span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="font-mono tabular-nums">
                    {origWidth}×{origHeight} px
                  </span>
                  {sourceSize > 0 && (
                    <>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(sourceSize)}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {activeTool.id === 'bg-remover' && bgPreviewUrl && (
                    <button
                      type="button"
                      onClick={() => setBgShowOriginal((v) => !v)}
                      className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                    >
                      {bgShowOriginal ? 'Show Cutout' : 'Compare Original'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Change Image
                  </button>
                </div>
              </div>

              <div className="relative min-h-[340px] sm:min-h-[420px] checkerboard-bg flex items-center justify-center p-6 sm:p-10 overflow-hidden">
                <div className="relative inline-block max-w-full">
                  <img
                    src={
                      activeTool.id === 'bg-remover' && bgPreviewUrl && !bgShowOriginal
                        ? bgPreviewUrl
                        : sourceUrl
                    }
                    alt={sourceName}
                    className="max-h-[380px] max-w-full object-contain block"
                  />

                  {/* Live Crop Overlay */}
                  {activeTool.id === 'cropper' && (
                    <div
                      className="absolute border-2 border-blue-600 bg-blue-500/10 pointer-events-none shadow-sm"
                      style={{
                        left: `${cropX}%`,
                        top: `${cropY}%`,
                        width: `${Math.min(100 - cropX, cropW)}%`,
                        height: `${Math.min(100 - cropY, cropH)}%`,
                      }}
                    />
                  )}

                  {/* Live Split Grid Overlay */}
                  {activeTool.id === 'splitter' && (
                    <div
                      className="absolute inset-0 pointer-events-none grid border border-blue-600/70"
                      style={{
                        gridTemplateColumns: `repeat(${splitCols}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${splitRows}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: splitCols * splitRows }).map((_, idx) => (
                        <div key={idx} className="border border-blue-500/60" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Tool Settings
          </h2>

          {activeTool.id === 'bg-remover' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Removal Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBgMode('flood')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                      bgMode === 'flood'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Edge Flood Fill
                  </button>
                  <button
                    type="button"
                    onClick={() => setBgMode('global')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                      bgMode === 'global'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All Matching Color
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Edge Flood Fill preserves matching colors safely inside your subject.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Background Color Target
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Auto Corner' },
                      { id: '#FFFFFF', label: 'White' },
                      { id: '#000000', label: 'Black' },
                      { id: '#00FF00', label: 'Green' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBgTarget(opt.id)}
                      className={`py-2 px-2 text-xs font-medium rounded-lg border cursor-pointer ${
                        bgTarget === opt.id
                          ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-700">
                  <button
                    type="button"
                    onClick={() => setBgTarget('custom')}
                    className={`text-xs font-medium cursor-pointer ${
                      bgTarget === 'custom' ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Or pick custom background color
                  </button>
                  <input
                    type="color"
                    value={bgCustomColor}
                    onChange={(e) => {
                      setBgCustomColor(e.target.value);
                      setBgTarget('custom');
                    }}
                    className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <span>Color Tolerance</span>
                  <span className="font-mono tabular-nums">{bgTolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={110}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <span>Soft Edge Feather</span>
                  <span className="font-mono tabular-nums">{bgFeather} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={bgFeather}
                  onChange={(e) => setBgFeather(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          )}

          {activeTool.id === 'icon-pack' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Icon Sizes to Bundle (ZIP)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {[16, 32, 64, 128, 256, 512, 1024].map((size) => {
                    const checked = iconSizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() =>
                          setIconSizes((prev) =>
                            prev.includes(size)
                              ? prev.filter((s) => s !== size)
                              : [...prev, size].sort((a, b) => a - b)
                          )
                        }
                        className={`py-2 px-2 text-xs font-mono font-semibold rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {size}px
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Creates {iconSizes.length} square transparent PNG files in a single ZIP archive.
              </div>
            </div>
          )}

          {activeTool.id === 'upscaler' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Upscale Multiplier
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 3, 4] as const).map((factor) => (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => setUpscaleFactor(factor)}
                      className={`py-2 text-sm font-mono font-semibold rounded-lg border cursor-pointer ${
                        upscaleFactor === factor
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {factor}×
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={upscaleSharpen}
                  onChange={(e) => setUpscaleSharpen(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Apply crisp edge sharpening
              </label>
              {origWidth > 0 && (
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  Output size: {Math.min(6000, origWidth * upscaleFactor)} ×{' '}
                  {Math.min(6000, origHeight * upscaleFactor)} px (PNG)
                </div>
              )}
            </div>
          )}

          {activeTool.id === 'cropper' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Aspect Ratio Preset
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['free', '1:1', '16:9', '4:3', '3:2'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => handleAspectChange(ratio)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border capitalize cursor-pointer ${
                        cropAspect === ratio
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-600 block mb-1">Left ({cropX}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={cropX}
                    onChange={(e) => setCropX(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1">Top ({cropY}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={cropY}
                    onChange={(e) => setCropY(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1">Width ({cropW}%)</label>
                  <input
                    type="range"
                    min={10}
                    max={100 - cropX}
                    value={cropW}
                    onChange={(e) => setCropW(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1">Height ({cropH}%)</label>
                  <input
                    type="range"
                    min={10}
                    max={100 - cropY}
                    value={cropH}
                    onChange={(e) => setCropH(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTool.id === 'splitter' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Rows ({splitRows})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={splitRows}
                    onChange={(e) => setSplitRows(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Columns ({splitCols})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={splitCols}
                    onChange={(e) => setSplitCols(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Creates {splitRows * splitCols} transparent PNG slices in a single ZIP archive.
              </div>
            </div>
          )}

          {activeTool.id === 'compressor' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Output Format
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['webp', 'jpeg', 'png'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setCompressFormat(fmt)}
                      className={`py-2 text-xs font-semibold uppercase rounded-lg border cursor-pointer ${
                        compressFormat === fmt
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              {compressFormat !== 'png' && (
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                    <span>Compression Quality</span>
                    <span className="font-mono tabular-nums">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              )}
            </div>
          )}

          {activeTool.id === 'resizer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Width (px)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeWidth}
                    onChange={(e) => handleResizeWidthChange(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Height (px)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8000}
                    value={resizeHeight}
                    onChange={(e) => handleResizeHeightChange(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLockAspect((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-blue-600 cursor-pointer"
              >
                {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
              </button>
            </div>
          )}

          {(activeTool.id === 'converter' ||
            activeTool.id === 'webp-to-png' ||
            activeTool.id === 'png-to-webp' ||
            activeTool.id === 'png-to-avif' ||
            activeTool.id === 'avif-to-jpg') && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Target Output Format
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['png', 'webp', 'jpeg', 'avif'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTargetFormat(fmt)}
                      className={`py-2 text-xs font-semibold uppercase rounded-lg border cursor-pointer ${
                        targetFormat === fmt
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : fmt}
                    </button>
                  ))}
                </div>
              </div>

              {targetFormat === 'jpeg' && (
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span>Transparent Background Fill</span>
                  <input
                    type="color"
                    value={jpgFillColor}
                    onChange={(e) => setJpgFillColor(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                  />
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {resultInfo && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                {resultInfo.label}
              </div>
              <div className="font-mono tabular-nums text-emerald-700">
                Output size: {formatBytes(resultInfo.size)}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!sourceUrl || processing}
            onClick={() => void handleProcessAndDownload()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            {processing ? 'Processing...' : activeTool.actionLabel}
          </button>

          <p className="text-xs text-slate-500 leading-relaxed">
            Runs 100% client-side in your browser using HTML5 Canvas. No paid API keys, watermarks, or server upload limits.
          </p>
        </div>
      </div>
    </div>
  );
};
