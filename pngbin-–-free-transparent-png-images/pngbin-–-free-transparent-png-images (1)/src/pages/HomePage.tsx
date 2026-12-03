import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowRightLeft,
  Crop,
  Eraser,
  FileImage,
  Grid2x2,
  Layers,
  Maximize2,
  Minimize2,
  Package,
  RefreshCw,
  Scaling,
  SlidersHorizontal,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { IMAGE_TOOLS, ImageToolId } from '../lib/imageTools.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { PngCard } from '../components/PngCard.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { VectorCard } from '../components/VectorCard.tsx';
import { VectorFormat } from '../types.ts';

const POPULAR_KEYWORDS = ['Mosque', 'Botanical Leaf', 'Lotus', 'Laptop', 'Trophy', '3D Cube', 'Lantern', 'Frame'];

export const HomePage: React.FC = () => {
  const { categories, publicImages, publicVectors, loading } = useCatalog();
  const navigate = useNavigate();
  const [selectedFilterSlug, setSelectedFilterSlug] = useState<string>('all');
  const [vectorFormatFilter, setVectorFormatFilter] = useState<'ALL' | VectorFormat>('ALL');

  const sortedLatest = useMemo(
    () =>
      [...publicImages].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      ),
    [publicImages]
  );

  const filteredLatestImages = useMemo(() => {
    if (selectedFilterSlug === 'all') {
      return sortedLatest.slice(0, 8);
    }
    return sortedLatest
      .filter((img) => img.categorySlug === selectedFilterSlug)
      .slice(0, 8);
  }, [sortedLatest, selectedFilterSlug]);

  const popularImages = useMemo(
    () =>
      [...publicImages]
        .sort((a, b) => b.downloads - a.downloads)
        .slice(0, 8),
    [publicImages]
  );

  const quickFilterCategories = useMemo(
    () =>
      categories
        .filter((cat) => publicImages.some((img) => img.categorySlug === cat.slug))
        .slice(0, 8),
    [categories, publicImages]
  );

  const showcasedVectors = useMemo(() => {
    const sorted = [...publicVectors].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    if (vectorFormatFilter === 'ALL') return sorted.slice(0, 4);
    return sorted.filter((v) => v.format === vectorFormatFilter).slice(0, 4);
  }, [publicVectors, vectorFormatFilter]);

  const availableVectorFormats = useMemo(() => {
    const set = new Set<VectorFormat>(publicVectors.map((v) => v.format));
    return (['CDR', 'AI', 'EPS', 'SVG', 'PDF', 'ZIP'] as VectorFormat[]).filter(
      (f) => set.has(f) || f === 'CDR' || f === 'SVG'
    );
  }, [publicVectors]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'PNGbin',
        url: origin,
        logo: `${origin}/favicon.svg`,
        description: 'Free Transparent PNG Images for Everyone',
      },
      {
        '@type': 'WebSite',
        name: 'PNGbin',
        url: origin,
        description: 'Download free high-quality transparent PNG images and free browser image editing tools.',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <div>
      <SeoHead
        title="PNGbin – Free Transparent PNG Images for Everyone"
        description="Download free high-quality transparent PNG images and edit, resize, crop, compress, or convert PNGs directly in your browser on PNGbin.com."
        canonicalPath="/"
        keywords="transparent png, free png images, png download, pngbin, transparent background png, online png tools"
        jsonLd={jsonLd}
      />

      {/* Editorial Hero */}
      <section
        className="relative bg-gradient-to-b from-slate-50 via-white to-white border-b border-slate-200 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(37, 99, 235, 0.06), transparent 70%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 lg:pt-16 lg:pb-14">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="text-xs font-semibold tracking-wide text-blue-600">
              Free Transparent PNG Images for Everyone
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-slate-900 leading-[1.12] mx-auto"
              style={{ textWrap: 'balance' }}
            >
              Download Free High-Quality{' '}
              <span className="text-blue-600">Premium Transparent PNG</span>{' '}
              Images
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Discover crisp, background-free 32-bit transparent PNG assets ready for websites, thumbnails, presentations, and print design.
            </p>

            <div className="max-w-2xl mx-auto pt-1">
              <SearchBar size="lg" />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-slate-500">
              <span className="font-medium text-slate-700">Popular searches:</span>
              {POPULAR_KEYWORDS.map((kw, idx) => (
                <React.Fragment key={kw}>
                  <button
                    type="button"
                    onClick={() => navigate(`/search?q=${encodeURIComponent(kw)}`)}
                    className="text-slate-600 hover:text-blue-600 underline-offset-4 hover:underline transition-colors cursor-pointer"
                  >
                    {kw}
                  </button>
                  {idx < POPULAR_KEYWORDS.length - 1 && (
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Balanced Platform Metrics Row */}
          <div className="mt-10 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="px-6 py-5 sm:px-7 sm:py-6 text-center sm:text-left">
                <div className="font-display text-2xl sm:text-3xl font-bold text-blue-600 font-mono tabular-nums tracking-tight">
                  1,000,000+
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-1">
                  Total PNG Downloads
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Trusted by creators worldwide
                </div>
              </div>

              <div className="px-6 py-5 sm:px-7 sm:py-6 text-center sm:text-left">
                <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                  100%
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-1">
                  Lossless Alpha Transparency
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  True 32-bit RGBA PNG cutouts
                </div>
              </div>

              <div className="px-6 py-5 sm:px-7 sm:py-6 text-center sm:text-left">
                <div className="font-display text-2xl sm:text-3xl font-bold text-blue-600 font-mono tabular-nums tracking-tight">
                  Free
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-1">
                  No Signup Required
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Instant one-click downloads
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AdSlot placement="homepage" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8" />

      {/* Latest PNG Images with Live Quick Filter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Latest PNG Uploads
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Fresh transparent PNG resources ready for immediate lossless download.
            </p>
          </div>
          <Link
            to={selectedFilterSlug === 'all' ? '/latest' : `/category/${selectedFilterSlug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            {selectedFilterSlug === 'all' ? 'View Latest' : 'Explore Collection'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Interactive Quick Filter Bar */}
        {quickFilterCategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
            <button
              type="button"
              onClick={() => setSelectedFilterSlug('all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedFilterSlug === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              All Uploads
            </button>
            {quickFilterCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedFilterSlug(cat.slug)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFilterSlug === cat.slug
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {loading && filteredLatestImages.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredLatestImages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredLatestImages.map((img) => (
              <PngCard key={img.id} image={img} />
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No PNG images found in this category yet.
            </p>
            <button
              type="button"
              onClick={() => setSelectedFilterSlug('all')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              Show All Uploads
            </button>
          </div>
        )}

        <AdSlot placement="in_grid" className="mt-10" />
      </section>

      {/* Popular PNG Images */}
      <section className="bg-slate-50 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Most Popular PNGs
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Top downloaded transparent graphics trusted by creators worldwide.
              </p>
            </div>
            <Link
              to="/popular"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              View Popular
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularImages.map((img) => (
              <PngCard key={img.id} image={img} />
            ))}
          </div>
        </div>
      </section>

      {/* Free CDR & Editable Vector Files Showcase */}
      {publicVectors.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Free CDR &amp; Vector Files
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Editable CorelDRAW (.CDR), Illustrator (.AI), EPS, and SVG design files ready for print &amp; layout work.
              </p>
            </div>
            <Link
              to="/vectors"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              View All Vectors
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
            <button
              type="button"
              onClick={() => setVectorFormatFilter('ALL')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                vectorFormatFilter === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              All Vectors
            </button>
            {availableVectorFormats.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setVectorFormatFilter(fmt)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vectorFormatFilter === fmt
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                .{fmt} Files
              </button>
            ))}
          </div>

          {showcasedVectors.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {showcasedVectors.map((vec) => (
                <VectorCard key={vec.id} vector={vec} />
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center space-y-2.5">
              <p className="text-sm text-slate-600">
                No .{vectorFormatFilter} vector files uploaded yet. Browse all available formats instead.
              </p>
              <button
                type="button"
                onClick={() => setVectorFormatFilter('ALL')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Show All Vectors
              </button>
            </div>
          )}
        </section>
      )}

      {/* Free Browser Image Tools */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Free Online Image Tools
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
              Convert, resize, compress, crop, split, and upscale images directly in your browser. Zero upload wait, no signup, and completely free to use.
            </p>
          </div>
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            Open Image Studio
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {IMAGE_TOOLS.map((tool) => {
            const iconMap: Record<ImageToolId, React.ReactNode> = {
              'bg-remover': <Eraser className="w-5 h-5" />,
              upscaler: <Maximize2 className="w-5 h-5" />,
              cropper: <Crop className="w-5 h-5" />,
              splitter: <Grid2x2 className="w-5 h-5" />,
              compressor: <Minimize2 className="w-5 h-5" />,
              resizer: <Scaling className="w-5 h-5" />,
              'icon-pack': <Package className="w-5 h-5" />,
              converter: <RefreshCw className="w-5 h-5" />,
              'webp-to-png': <FileImage className="w-5 h-5" />,
              'png-to-webp': <ArrowRightLeft className="w-5 h-5" />,
              'png-to-avif': <Layers className="w-5 h-5" />,
              'avif-to-jpg': <SlidersHorizontal className="w-5 h-5" />,
            };
            return (
              <Link
                key={tool.id}
                to={`/tools/${tool.slug}`}
                className="group bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                    {iconMap[tool.id]}
                  </div>
                  <h3 className="font-display text-[15px] font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
                <div className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1 pt-1">
                  Open tool
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Editorial Craft & Quality Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900">
              01. True 32-Bit Alpha Transparency
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every asset is verified to retain clean alpha channels without jagged edges, white background halos, or lossy JPEG compression.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900">
              02. Full-Resolution Original Files
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fast WebP thumbnails make browsing effortless, while every download delivers the untouched original PNG directly to your device.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900">
              03. Ready for Every Creative Canvas
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Test every graphic on checkerboard, pure white, or dark slate backgrounds before downloading—ready for Figma, Photoshop, Canva, and web apps.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
