import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Download, FileCode2, ShieldCheck } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { formatBytes, formatNumber } from '../lib/utils.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { VectorCard } from '../components/VectorCard.tsx';

type PreviewStage = 'checkerboard' | 'light' | 'dark';

export const VectorDetailPage: React.FC = () => {
  const { vectorSlug } = useParams<{ vectorSlug: string }>();
  const { publicVectors, recordVectorDownloadAndTrigger } = useCatalog();

  const [previewStage, setPreviewStage] = useState<PreviewStage>('checkerboard');
  const [downloadedRecently, setDownloadedRecently] = useState(false);

  const vector = useMemo(
    () => publicVectors.find((v) => v.slug === vectorSlug),
    [publicVectors, vectorSlug]
  );

  const relatedVectors = useMemo(() => {
    if (!vector) return [];
    const sameCat = publicVectors.filter(
      (v) => v.id !== vector.id && (v.categoryId === vector.categoryId || v.format === vector.format)
    );
    const others = publicVectors.filter(
      (v) => v.id !== vector.id && v.categoryId !== vector.categoryId && v.format !== vector.format
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [vector, publicVectors]);

  if (!vector) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <SeoHead
          title="Vector File Not Found | PNGbin"
          description="The requested CDR or vector design file could not be found."
          noIndex
        />
        <FileCode2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
          Vector file not found
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          This CDR or vector resource may have been removed or unpublished.
        </p>
        <Link
          to="/vectors"
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Browse CDR &amp; Vector Files
        </Link>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const canonicalPath = `/vectors/${vector.slug}/`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        { '@type': 'ListItem', position: 2, name: 'CDR & Vector Files', item: `${origin}/vectors` },
        { '@type': 'ListItem', position: 3, name: vector.title, item: `${origin}${canonicalPath}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: vector.title,
      description: vector.description,
      thumbnailUrl: `${origin}${vector.previewPath}`,
      encodingFormat: vector.format,
      isAccessibleForFree: true,
      url: `${origin}${canonicalPath}`,
      publisher: {
        '@type': 'Organization',
        name: 'PNGbin',
      },
    },
  ];

  const handleDownload = async () => {
    await recordVectorDownloadAndTrigger(vector);
    setDownloadedRecently(true);
    setTimeout(() => setDownloadedRecently(false), 2500);
  };

  const stageBgClass =
    previewStage === 'dark'
      ? 'bg-slate-900'
      : previewStage === 'light'
      ? 'bg-white'
      : 'checkerboard-bg';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SeoHead
        title={vector.seoTitle || `${vector.title} (${vector.format}) – Free Download | PNGbin`}
        description={
          vector.seoDescription ||
          vector.description ||
          `Download free editable ${vector.title} (${vector.format} format) on PNGbin.com.`
        }
        canonicalPath={canonicalPath}
        ogImage={vector.previewPath}
        keywords={vector.tags.join(', ')}
        jsonLd={jsonLd}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mb-5">
        <Link to="/" className="hover:text-blue-600">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/vectors" className="hover:text-blue-600">
          CDR &amp; Vector Files
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/vectors?format=${vector.format.toLowerCase()}`} className="hover:text-blue-600">
          .{vector.format} Files
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-900 font-medium truncate max-w-xs sm:max-w-md">
          {vector.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Design Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="font-semibold text-slate-800">Design Preview</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono font-semibold text-blue-600">{vector.format} Source File</span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'checkerboard', label: 'Grid' },
                    { id: 'light', label: 'Light' },
                    { id: 'dark', label: 'Dark' },
                  ] as Array<{ id: PreviewStage; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPreviewStage(mode.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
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

            <div className={`min-h-[340px] sm:min-h-[440px] ${stageBgClass} flex items-center justify-center p-6 sm:p-10`}>
              <img
                src={vector.previewPath}
                alt={vector.title}
                referrerPolicy="no-referrer"
                className="max-h-[400px] max-w-full object-contain"
              />
            </div>
          </div>

          <AdSlot placement="detail" />
        </div>

        {/* Right: Metadata & Download */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold text-white bg-slate-900 rounded">
                  .{vector.format}
                </span>
                <Link
                  to={`/category/${vector.categorySlug}`}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  {vector.categoryName}
                </Link>
              </div>
              <h1
                className="font-display text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight leading-snug mt-2"
                style={{ textWrap: 'balance' }}
              >
                {vector.title}
              </h1>
              {vector.description && (
                <p className="text-sm text-slate-600 leading-relaxed mt-2.5">
                  {vector.description}
                </p>
              )}
            </div>

            {/* Specs */}
            <dl className="grid grid-cols-3 divide-x divide-slate-100 py-4 border-y border-slate-100 text-sm">
              <div className="pr-3">
                <dt className="text-xs text-slate-500">Format</dt>
                <dd className="font-mono font-bold text-slate-900 mt-1 text-sm">
                  .{vector.format}
                </dd>
              </div>
              <div className="px-3">
                <dt className="text-xs text-slate-500">File Size</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-1 text-sm">
                  {formatBytes(vector.fileSize)}
                </dd>
              </div>
              <div className="pl-3">
                <dt className="text-xs text-slate-500">Downloads</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-1 text-sm">
                  {formatNumber(vector.downloads)}
                </dd>
              </div>
            </dl>

            {vector.softwareNote && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-700">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Compatibility &amp; Usage</div>
                  <div className="mt-0.5 text-slate-600">{vector.softwareNote}</div>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-700 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 cursor-pointer"
              >
                {downloadedRecently ? (
                  <>
                    <Check className="w-5 h-5" />
                    Downloading .{vector.format} File...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Download Free {vector.format} ({formatBytes(vector.fileSize)})
                  </>
                )}
              </button>
              <p className="text-xs text-slate-500 text-center">
                Original editable .{vector.format.toLowerCase()} source file · Free download, no signup required
              </p>
            </div>

            <AdSlot placement="download" />

            {vector.tags.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-semibold text-slate-500 mb-2">Tags</h2>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                  {vector.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/vectors?q=${encodeURIComponent(tag)}`}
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

      {/* Related Vectors */}
      {relatedVectors.length > 0 && (
        <section className="mt-16 pt-12 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              More Free CDR &amp; Vector Files
            </h2>
            <Link to="/vectors" className="text-sm font-semibold text-blue-600 hover:underline">
              Browse All Vectors
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedVectors.map((rel) => (
              <VectorCard key={rel.id} vector={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
