import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Crop,
  Download,
  Eraser,
  Grid2x2,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Package,
  RefreshCw,
  RotateCcw,
  Scaling,
  SlidersHorizontal,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import {
  IMAGE_TOOLS,
  ImageToolId,
  canvasToBlob,
  copyPngBlobToClipboard,
  extractDominantColors,
  generateMultiSizeIconPackZip,
  loadHtmlImage,
  renderCustomizedPngCanvas,
  triggerBlobDownload,
} from '../lib/imageTools.ts';
import { formatBytes } from '../lib/utils.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { PngCard } from '../components/PngCard.tsx';
import { SeoHead } from '../components/SeoHead.tsx';

type PreviewStageMode =
  | 'checkerboard'
  | 'light'
  | 'dark'
  | 'youtube'
  | 'instagram'
  | 'poster';

const TINT_PRESETS = ['#2563EB', '#0F172A', '#DC2626', '#059669', '#D97706', '#FFFFFF'];
const OUTLINE_PRESETS = ['#FFFFFF', '#0F172A', '#2563EB', '#F59E0B'];

export const ImageDetailPage: React.FC = () => {
  const { categorySlug, imageSlug } = useParams<{ categorySlug: string; imageSlug: string }>();
  const { publicImages, recordDownloadAndTrigger } = useCatalog();

  const [previewStage, setPreviewStage] = useState<PreviewStageMode>('checkerboard');
  const [downloadedRecently, setDownloadedRecently] = useState(false);

  // Palette & clipboard utility state
  const [paletteColors, setPaletteColors] = useState<string[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedCss, setCopiedCss] = useState(false);
  const [copyPngStatus, setCopyPngStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [copyPngError, setCopyPngError] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState(false);

  // Live Customizer state
  const [activeTab, setActiveTab] = useState<'customize' | 'tools'>('customize');
  const [tintEnabled, setTintEnabled] = useState(false);
  const [tintColor, setTintColor] = useState('#2563EB');
  const [shadowEnabled, setShadowEnabled] = useState(false);
  const [shadowStrength, setShadowStrength] = useState(18);
  const [outlineEnabled, setOutlineEnabled] = useState(false);
  const [outlineColor, setOutlineColor] = useState('#FFFFFF');
  const [outlineWidth, setOutlineWidth] = useState(10);
  const [customPreviewUrl, setCustomPreviewUrl] = useState<string>('');

  const isCustomized = tintEnabled || shadowEnabled || outlineEnabled;

  const image = useMemo(
    () =>
      publicImages.find(
        (img) => img.slug === imageSlug && (!categorySlug || img.categorySlug === categorySlug)
      ) || publicImages.find((img) => img.slug === imageSlug),
    [publicImages, categorySlug, imageSlug]
  );

  const relatedImages = useMemo(() => {
    if (!image) return [];
    const sameCat = publicImages.filter(
      (item) => item.id !== image.id && item.categoryId === image.categoryId
    );
    const tagged = publicImages.filter(
      (item) =>
        item.id !== image.id &&
        item.categoryId !== image.categoryId &&
        item.tags.some((t) => image.tags.includes(t))
    );
    return [...sameCat, ...tagged].slice(0, 4);
  }, [image, publicImages]);

  // Reset customization when navigating to another PNG & auto-extract palette
  useEffect(() => {
    setTintEnabled(false);
    setShadowEnabled(false);
    setOutlineEnabled(false);
    setPaletteColors([]);
    setCopyPngStatus('idle');
    setCopyPngError(null);

    if (!image) return;
    let cancelled = false;
    loadHtmlImage(image.imagePath)
      .then((img) => {
        if (cancelled) return;
        const colors = extractDominantColors(img, 5);
        setPaletteColors(colors);
      })
      .catch(() => {
        // Ignore silent extraction failure
      });

    return () => {
      cancelled = true;
    };
  }, [image]);

  // Render live customized PNG preview blob URL when customization options are active
  useEffect(() => {
    if (!image || !isCustomized) {
      setCustomPreviewUrl((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return '';
      });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const img = await loadHtmlImage(image.imagePath);
        if (cancelled) return;
        const canvas = renderCustomizedPngCanvas(img, {
          tintEnabled,
          tintColor,
          shadowEnabled,
          shadowStrength,
          outlineEnabled,
          outlineColor,
          outlineWidth,
        });
        const blob = await canvasToBlob(canvas, 'image/png');
        if (!blob || cancelled) return;
        const url = URL.createObjectURL(blob);
        setCustomPreviewUrl((prev) => {
          if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
      } catch {
        // Fallback to original image silently
      }
    }, 60);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    image,
    isCustomized,
    tintEnabled,
    tintColor,
    shadowEnabled,
    shadowStrength,
    outlineEnabled,
    outlineColor,
    outlineWidth,
  ]);

  useEffect(() => {
    return () => {
      if (customPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customPreviewUrl);
      }
    };
  }, [customPreviewUrl]);

  if (!image) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <SeoHead
          title="PNG Not Found | PNGbin"
          description="The requested transparent PNG could not be found."
          noIndex
        />
        <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
          Transparent PNG not found
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          This image may have been moved or is no longer published.
        </p>
        <Link
          to="/all"
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Browse All PNGs
        </Link>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const canonicalPath = `/${image.categorySlug}/${image.slug}/`;
  const activePreviewSrc = isCustomized && customPreviewUrl ? customPreviewUrl : image.imagePath;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        {
          '@type': 'ListItem',
          position: 2,
          name: image.categoryName,
          item: `${origin}/category/${image.categorySlug}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: image.title,
          item: `${origin}${canonicalPath}`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ImageObject',
      name: image.title,
      description: image.description,
      contentUrl: `${origin}${image.imagePath}`,
      thumbnailUrl: `${origin}${image.thumbnailPath}`,
      encodingFormat: image.fileType || 'image/png',
      width: image.width,
      height: image.height,
      isAccessibleForFree: true,
      creditText: 'PNGbin.com',
      license: `${origin}/terms`,
      acquireLicensePage: `${origin}${canonicalPath}`,
    },
  ];

  const handleDownloadOriginal = async () => {
    await recordDownloadAndTrigger(image);
    setDownloadedRecently(true);
    setTimeout(() => setDownloadedRecently(false), 2500);
  };

  const handleDownloadCustomized = async () => {
    try {
      const img = await loadHtmlImage(image.imagePath);
      const canvas = renderCustomizedPngCanvas(img, {
        tintEnabled,
        tintColor,
        shadowEnabled,
        shadowStrength,
        outlineEnabled,
        outlineColor,
        outlineWidth,
      });
      const blob = await canvasToBlob(canvas, 'image/png');
      if (!blob) return;
      triggerBlobDownload(blob, `${image.slug}-custom.png`);
      setDownloadedRecently(true);
      setTimeout(() => setDownloadedRecently(false), 2500);
    } catch {
      await handleDownloadOriginal();
    }
  };

  const handleCopyPng = async () => {
    setCopyPngError(null);
    try {
      const img = await loadHtmlImage(image.imagePath);
      const canvas = isCustomized
        ? renderCustomizedPngCanvas(img, {
            tintEnabled,
            tintColor,
            shadowEnabled,
            shadowStrength,
            outlineEnabled,
            outlineColor,
            outlineWidth,
          })
        : (() => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            c.getContext('2d')?.drawImage(img, 0, 0);
            return c;
          })();
      const blob = await canvasToBlob(canvas, 'image/png');
      if (!blob) throw new Error('Could not encode PNG.');
      await copyPngBlobToClipboard(blob);
      setCopyPngStatus('copied');
      setTimeout(() => setCopyPngStatus('idle'), 2200);
    } catch (err) {
      setCopyPngStatus('error');
      setCopyPngError(
        err instanceof Error
          ? err.message
          : 'Browser blocked direct image copy. Use Download PNG instead.'
      );
      setTimeout(() => setCopyPngStatus('idle'), 3200);
    }
  };

  const handleDownloadIconPack = async () => {
    setZipLoading(true);
    try {
      const img = await loadHtmlImage(image.imagePath);
      const { blob } = await generateMultiSizeIconPackZip(
        img,
        image.slug,
        [64, 128, 256, 512, 1024]
      );
      triggerBlobDownload(blob, `${image.slug}-icon-pack.zip`);
    } finally {
      setZipLoading(false);
    }
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyCss = async () => {
    try {
      const snippet = `background-image: url("${origin}${image.imagePath}");\nbackground-size: contain;\nbackground-repeat: no-repeat;`;
      await navigator.clipboard.writeText(snippet);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const resetCustomization = () => {
    setTintEnabled(false);
    setShadowEnabled(false);
    setOutlineEnabled(false);
  };

  const stageBgClass =
    previewStage === 'dark'
      ? 'bg-slate-900'
      : previewStage === 'light'
      ? 'bg-white'
      : previewStage === 'youtube' || previewStage === 'instagram' || previewStage === 'poster'
      ? 'bg-slate-100'
      : 'checkerboard-bg';

  const stageOptions: Array<{ id: PreviewStageMode; label: string }> = [
    { id: 'checkerboard', label: 'Grid' },
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
    { id: 'youtube', label: 'YouTube 16:9' },
    { id: 'instagram', label: 'Post 1:1' },
    { id: 'poster', label: 'Poster' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SeoHead
        title={image.seoTitle || `${image.title} – Free Transparent PNG | PNGbin`}
        description={
          image.seoDescription ||
          image.description ||
          `Download ${image.title} (${image.width}x${image.height}px) transparent PNG for free.`
        }
        canonicalPath={canonicalPath}
        ogImage={image.imagePath}
        keywords={image.tags.join(', ')}
        jsonLd={jsonLd}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mb-5">
        <Link to="/" className="hover:text-blue-600">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/all" className="hover:text-blue-600">All PNGs</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/category/${image.categorySlug}`} className="hover:text-blue-600">
          {image.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-900 font-medium truncate max-w-xs sm:max-w-md">
          {image.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive Canvas + Mockups + Color Palette */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="font-semibold text-slate-800">Live Preview</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {image.width} × {image.height} px
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {stageOptions.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPreviewStage(mode.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      previewStage === mode.id
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`min-h-[340px] sm:min-h-[460px] ${stageBgClass} flex items-center justify-center p-6 sm:p-10`}>
              {previewStage === 'youtube' ? (
                <div className="w-full max-w-[540px] aspect-video rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 border border-slate-700/70 shadow-lg p-6 sm:p-8 flex items-center justify-between gap-4 overflow-hidden">
                  <div className="space-y-2.5 max-w-[56%]">
                    <span className="inline-block text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold">
                      {image.categoryName}
                    </span>
                    <div className="font-display text-lg sm:text-2xl font-bold text-white leading-tight line-clamp-3">
                      {image.title}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      16:9 Thumbnail Preview
                    </div>
                  </div>
                  <div className="w-[42%] h-full flex items-center justify-center">
                    <img
                      src={activePreviewSrc}
                      alt={image.altText || image.title}
                      className="max-h-full max-w-full object-contain drop-shadow-md"
                    />
                  </div>
                </div>
              ) : previewStage === 'instagram' ? (
                <div className="w-full max-w-[360px] aspect-square rounded-2xl bg-gradient-to-br from-white via-slate-50 to-blue-50 border border-slate-200 shadow-md p-7 flex flex-col justify-between items-center text-center">
                  <div className="w-full flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">PNGbin Studio</span>
                    <span className="font-mono">1:1 Square</span>
                  </div>
                  <img
                    src={activePreviewSrc}
                    alt={image.altText || image.title}
                    className="max-h-[220px] max-w-full object-contain"
                  />
                  <div className="text-xs font-semibold text-slate-800 truncate max-w-full">
                    {image.title}
                  </div>
                </div>
              ) : previewStage === 'poster' ? (
                <div className="w-full max-w-[300px] aspect-[3/4] rounded-xl bg-amber-50/90 border border-amber-200/90 shadow-md p-6 flex flex-col items-center justify-between text-center">
                  <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-900/70">
                    {image.categoryName}
                  </div>
                  <img
                    src={activePreviewSrc}
                    alt={image.altText || image.title}
                    className="max-h-[210px] max-w-full object-contain"
                  />
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-slate-900 line-clamp-2">
                      {image.title}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Print Ready PNG · {image.width}×{image.height}
                    </div>
                  </div>
                </div>
              ) : (
                <img
                  src={activePreviewSrc}
                  alt={image.altText || image.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[400px] max-w-full object-contain"
                />
              )}
            </div>

            {/* Auto-Extracted Color Palette & CSS Snippet Strip */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-1">
                  Colors:
                </span>
                {paletteColors.length > 0 ? (
                  paletteColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => void handleCopyHex(hex)}
                      title={`Copy ${hex}`}
                      className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-xs border border-slate-300/80 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{copiedHex === hex ? 'Copied' : hex}</span>
                    </button>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-400">Extracting palette...</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleCopyCss()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors cursor-pointer"
              >
                {copiedCss ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCss ? 'Copied CSS' : 'Copy CSS'}
              </button>
            </div>
          </div>

          <AdSlot placement="detail" />
        </div>

        {/* Right: Details, Download, Copy/ZIP Utilities & Quick Customizer / Tools */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5 shadow-sm">
            <div>
              <Link
                to={`/category/${image.categorySlug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-4"
              >
                {image.categoryName}
              </Link>
              <h1
                className="font-display text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight leading-snug mt-1.5"
                style={{ textWrap: 'balance' }}
              >
                {image.title}
              </h1>
              {image.description && (
                <p className="text-sm text-slate-600 leading-relaxed mt-2.5">
                  {image.description}
                </p>
              )}
            </div>

            {/* Technical Specifications */}
            <dl className="grid grid-cols-3 divide-x divide-slate-100 py-4 border-y border-slate-100 text-sm">
              <div className="pr-3">
                <dt className="text-xs text-slate-500">Dimensions</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-1 text-[13px] sm:text-sm">
                  {image.width} × {image.height}
                </dd>
              </div>
              <div className="px-3">
                <dt className="text-xs text-slate-500">File Size</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-1 text-[13px] sm:text-sm">
                  {formatBytes(image.fileSize)}
                </dd>
              </div>
              <div className="pl-3">
                <dt className="text-xs text-slate-500">Format</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-1 text-[13px] sm:text-sm">
                  Alpha PNG
                </dd>
              </div>
            </dl>

            {/* Primary Download & Quick Utilities */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  void (isCustomized ? handleDownloadCustomized() : handleDownloadOriginal())
                }
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-700 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 cursor-pointer"
              >
                {downloadedRecently ? (
                  <>
                    <Check className="w-5 h-5" />
                    {isCustomized ? 'Downloading Customized PNG...' : 'Downloading Original PNG...'}
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    {isCustomized
                      ? 'Download Customized PNG'
                      : `Download Free PNG (${formatBytes(image.fileSize)})`}
                  </>
                )}
              </button>

              {/* 1-Click Copy PNG & Multi-Size Icon Pack ZIP */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyPng()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  {copyPngStatus === 'copied' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied PNG!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-blue-600" />
                      Copy PNG
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={zipLoading}
                  onClick={() => void handleDownloadIconPack()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Package className="w-3.5 h-3.5 text-blue-600" />
                  {zipLoading ? 'Building ZIP...' : 'Icon Pack ZIP'}
                </button>
              </div>

              {copyPngError && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-center">
                  {copyPngError}
                </p>
              )}

              {isCustomized ? (
                <div className="flex items-center justify-center gap-3 text-xs pt-0.5">
                  <button
                    type="button"
                    onClick={() => void handleDownloadOriginal()}
                    className="font-medium text-blue-600 hover:underline cursor-pointer"
                  >
                    Download Original PNG
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={resetCustomization}
                    className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Reset edits
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center">
                  Original lossless PNG file · No registration required
                </p>
              )}
            </div>

            <AdSlot placement="download" />

            {/* Tabbed Quick Customize & Browser Tools below Download section */}
            <div className="pt-5 border-t border-slate-100 space-y-4">
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('customize')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'customize'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Quick Customize
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('tools')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'tools'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Browser Tools
                </button>
              </div>

              {activeTab === 'customize' ? (
                <div className="space-y-4">
                  {/* Color Tint */}
                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tintEnabled}
                          onChange={(e) => setTintEnabled(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Color Tint
                      </label>
                      <input
                        type="color"
                        value={tintColor}
                        onChange={(e) => {
                          setTintColor(e.target.value);
                          setTintEnabled(true);
                        }}
                        aria-label="Custom tint color"
                        className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TINT_PRESETS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setTintColor(hex);
                            setTintEnabled(true);
                          }}
                          className={`w-6 h-6 rounded-md border cursor-pointer transition-transform ${
                            tintEnabled && tintColor.toUpperCase() === hex
                              ? 'border-blue-600 ring-2 ring-blue-200 scale-105'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: hex }}
                          title={`Tint ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Sticker Outline */}
                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={outlineEnabled}
                          onChange={(e) => setOutlineEnabled(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Sticker Outline
                      </label>
                      <div className="flex items-center gap-1.5">
                        {OUTLINE_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              setOutlineColor(hex);
                              setOutlineEnabled(true);
                            }}
                            className={`w-5 h-5 rounded-md border cursor-pointer ${
                              outlineEnabled && outlineColor.toUpperCase() === hex
                                ? 'border-blue-600 ring-2 ring-blue-200'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: hex }}
                            title={`Outline ${hex}`}
                          />
                        ))}
                        <input
                          type="color"
                          value={outlineColor}
                          onChange={(e) => {
                            setOutlineColor(e.target.value);
                            setOutlineEnabled(true);
                          }}
                          aria-label="Custom outline color"
                          className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                        />
                      </div>
                    </div>
                    {outlineEnabled && (
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                          <span>Outline Thickness</span>
                          <span className="font-mono tabular-nums">{outlineWidth} px</span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={28}
                          value={outlineWidth}
                          onChange={(e) => setOutlineWidth(Number(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>

                  {/* Drop Shadow */}
                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={shadowEnabled}
                          onChange={(e) => setShadowEnabled(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Soft Drop Shadow
                      </label>
                      {isCustomized && (
                        <button
                          type="button"
                          onClick={resetCustomization}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                      )}
                    </div>
                    {shadowEnabled && (
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                          <span>Shadow Blur</span>
                          <span className="font-mono tabular-nums">{shadowStrength} px</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={40}
                          value={shadowStrength}
                          onChange={(e) => setShadowStrength(Number(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-600">
                      Open this PNG inside any free tool:
                    </span>
                    <Link
                      to={`/tools/background-remover?src=${encodeURIComponent(image.imagePath)}&name=${encodeURIComponent(image.slug)}&back=${encodeURIComponent(canonicalPath)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                    >
                      Open Studio
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {IMAGE_TOOLS.filter(
                      (t) => t.id !== 'webp-to-png' && t.id !== 'avif-to-jpg'
                    ).map((tool) => {
                      const shortLabels: Partial<Record<ImageToolId, string>> = {
                        'bg-remover': 'BG Remover',
                        upscaler: 'Upscale 2×–4×',
                        cropper: 'Crop PNG',
                        splitter: 'Split Grid ZIP',
                        compressor: 'Compress Size',
                        resizer: 'Resize PNG',
                        'icon-pack': 'Icon Pack ZIP',
                        converter: 'Format Converter',
                        'png-to-webp': 'PNG to WEBP',
                        'png-to-avif': 'PNG to AVIF',
                      };
                      const toolIcon: Partial<Record<ImageToolId, React.ReactNode>> = {
                        'bg-remover': <Eraser className="w-3.5 h-3.5" />,
                        upscaler: <Maximize2 className="w-3.5 h-3.5" />,
                        resizer: <Scaling className="w-3.5 h-3.5" />,
                        cropper: <Crop className="w-3.5 h-3.5" />,
                        compressor: <Minimize2 className="w-3.5 h-3.5" />,
                        splitter: <Grid2x2 className="w-3.5 h-3.5" />,
                        'icon-pack': <Package className="w-3.5 h-3.5" />,
                      };
                      const toolUrl = `/tools/${tool.slug}?src=${encodeURIComponent(
                        image.imagePath
                      )}&name=${encodeURIComponent(image.slug)}&back=${encodeURIComponent(canonicalPath)}`;

                      return (
                        <Link
                          key={tool.id}
                          to={toolUrl}
                          className="group flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-300 rounded-xl transition-colors"
                        >
                          <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white text-blue-600 flex items-center justify-center shrink-0 transition-colors">
                            {toolIcon[tool.id] || <RefreshCw className="w-3.5 h-3.5" />}
                          </span>
                          <span className="whitespace-nowrap">
                            {shortLabels[tool.id] || tool.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {image.tags.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-semibold text-slate-500 mb-2">
                  Related Tags
                </h2>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                  {image.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/search?q=${encodeURIComponent(tag)}`}
                      className="text-slate-600 hover:text-blue-600 hover:underline"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related & Similar PNGs */}
      {relatedImages.length > 0 && (
        <section className="mt-16 pt-12 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Related Transparent PNGs
            </h2>
            <Link
              to={`/category/${image.categorySlug}`}
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              More in {image.categoryName}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedImages.map((rel) => (
              <PngCard key={rel.id} image={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
