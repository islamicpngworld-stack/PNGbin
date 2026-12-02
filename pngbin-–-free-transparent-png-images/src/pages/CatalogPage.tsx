import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { formatNumber } from '../lib/utils.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { PngCard } from '../components/PngCard.tsx';
import { SearchBar } from '../components/SearchBar.tsx';
import { SeoHead } from '../components/SeoHead.tsx';

export type CatalogMode = 'all' | 'latest' | 'popular' | 'featured' | 'category' | 'search';

const PAGE_SIZE = 12;

export const CatalogPage: React.FC<{ mode: CatalogMode }> = ({ mode }) => {
  const { categories, publicImages } = useCatalog();
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const searchQuery = searchParams.get('q') || '';
  const initialSort =
    mode === 'popular' ? 'popular' : mode === 'latest' ? 'latest' : 'latest';
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'title'>(initialSort);
  const [selectedCatSlug, setSelectedCatSlug] = useState<string>(slug || 'all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedCatSlug(slug || 'all');
    setPage(1);
    if (mode === 'popular') setSortBy('popular');
    else setSortBy('latest');
  }, [slug, mode, searchQuery]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === (slug || selectedCatSlug)),
    [categories, slug, selectedCatSlug]
  );

  const filteredImages = useMemo(() => {
    let list = [...publicImages];

    if (mode === 'featured') {
      list = list.filter((img) => img.isFeatured);
    }

    if (mode === 'category' && slug) {
      list = list.filter((img) => img.categorySlug === slug);
    } else if (selectedCatSlug !== 'all') {
      list = list.filter((img) => img.categorySlug === selectedCatSlug);
    }

    if (mode === 'search' && searchQuery.trim()) {
      const terms = searchQuery.trim().toLowerCase().split(/\s+/);
      list = list.filter((img) => {
        const haystack = [
          img.title,
          img.description,
          img.categoryName,
          img.categorySlug,
          ...img.tags,
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((t) => haystack.includes(t));
      });
    }

    if (sortBy === 'popular') {
      list.sort((a, b) => b.downloads - a.downloads);
    } else if (sortBy === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    return list;
  }, [publicImages, mode, slug, selectedCatSlug, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredImages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredImages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  let pageTitle = 'All Transparent PNG Images | PNGbin';
  let pageHeading = 'All Transparent PNG Images';
  let pageDesc = 'Browse the complete library of free high-resolution transparent PNG images on PNGbin.com.';
  let canonicalPath = '/all';

  if (mode === 'latest') {
    pageTitle = 'Latest Transparent PNG Images | PNGbin';
    pageHeading = 'Latest Transparent PNGs';
    pageDesc = 'Recently published transparent PNG cutouts ready for free download on PNGbin.com.';
    canonicalPath = '/latest';
  } else if (mode === 'popular') {
    pageTitle = 'Most Popular Transparent PNG Images | PNGbin';
    pageHeading = 'Popular Transparent PNGs';
    pageDesc = 'Most downloaded free transparent PNG graphics across all creative categories on PNGbin.com.';
    canonicalPath = '/popular';
  } else if (mode === 'featured') {
    pageTitle = 'Popular Transparent PNG Images | PNGbin';
    pageHeading = 'Popular Transparent PNGs';
    pageDesc = 'Hand-picked transparent PNG illustrations, icons, and cutouts selected by PNGbin.';
    canonicalPath = '/popular';
  } else if (mode === 'category' && activeCategory) {
    pageTitle = activeCategory.seoTitle || `${activeCategory.name} – Free Download | PNGbin`;
    pageHeading = activeCategory.name;
    pageDesc = activeCategory.seoDescription || activeCategory.description;
    canonicalPath = `/category/${activeCategory.slug}`;
  } else if (mode === 'search') {
    pageTitle = searchQuery ? `Search: ${searchQuery} – Transparent PNGs | PNGbin` : 'Search Transparent PNGs | PNGbin';
    pageHeading = searchQuery ? `Results for “${searchQuery}”` : 'Search Transparent PNGs';
    pageDesc = `Explore free transparent PNG images matching ${searchQuery || 'your query'} on PNGbin.`;
    canonicalPath = '/search';
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const catalogJsonLd =
    mode === 'search'
      ? undefined
      : [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: pageHeading,
            description: pageDesc,
            url: `${origin}${canonicalPath}`,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
              {
                '@type': 'ListItem',
                position: 2,
                name: pageHeading,
                item: `${origin}${canonicalPath}`,
              },
            ],
          },
        ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SeoHead
        title={pageTitle}
        description={pageDesc}
        canonicalPath={canonicalPath}
        noIndex={mode === 'search'}
        jsonLd={catalogJsonLd}
      />

      {/* Header & Search */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <Link to="/" className="hover:text-blue-600">Home</Link>
              <span aria-hidden="true">/</span>
              {mode === 'category' && (
                <>
                  <Link to="/categories" className="hover:text-blue-600">Categories</Link>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span className="text-slate-900 font-medium">{pageHeading}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {pageHeading}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{pageDesc}</p>
          </div>

          <div className="w-full lg:w-[420px] shrink-0">
            <SearchBar
              size="md"
              initialQuery={searchQuery}
              onSearchSubmit={(q) => {
                if (mode === 'search') {
                  setSearchParams({ q });
                } else {
                  navigate(`/search?q=${encodeURIComponent(q)}`);
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {mode !== 'category' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelectedCatSlug('all');
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCatSlug === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                All Categories
              </button>
              {categories.slice(0, 10).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCatSlug(cat.slug);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCatSlug === cat.slug
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </>
          )}
          {mode === 'category' && (
            <Link
              to="/categories"
              className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              Browse all {categories.length} categories
            </Link>
          )}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {formatNumber(filteredImages.length)} results
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular' | 'title')}
            aria-label="Sort PNG images"
            className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
          >
            <option value="latest">Sort: Latest</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="title">Sort: Title A–Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9">
          {pageItems.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {pageItems.map((img) => (
                  <PngCard key={img.id} image={img} />
                ))}
              </div>

              <AdSlot placement="in_grid" className="my-8" />

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="px-3 py-2 text-xs font-mono tabular-nums text-slate-600">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <SearchX className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
                No transparent PNGs matched your query
              </h2>
              <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
                Try a broader keyword or explore one of our popular categories below.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <AdSlot placement="sidebar" />

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Categories
            </h3>
            <ul className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      (slug || selectedCatSlug) === cat.slug
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>{cat.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
