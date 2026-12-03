import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileCode2, Search } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { VectorFormat } from '../types.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { SeoHead } from '../components/SeoHead.tsx';
import { VectorCard } from '../components/VectorCard.tsx';

const FORMAT_TABS: Array<'ALL' | VectorFormat> = ['ALL', 'CDR', 'AI', 'EPS', 'SVG', 'PDF', 'ZIP'];
const PAGE_SIZE = 24;

export const VectorsPage: React.FC = () => {
  const { publicVectors, categories } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFormat = (searchParams.get('format')?.toUpperCase() || 'ALL') as 'ALL' | VectorFormat;
  const [formatFilter, setFormatFilter] = useState<'ALL' | VectorFormat>(
    FORMAT_TABS.includes(initialFormat) ? initialFormat : 'ALL'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'title'>('latest');
  const [page, setPage] = useState<number>(1);

  const filteredVectors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = [...publicVectors];

    if (formatFilter !== 'ALL') {
      list = list.filter((v) => v.format === formatFilter);
    }
    if (categoryFilter !== 'all') {
      list = list.filter((v) => v.categoryId === categoryFilter);
    }
    if (q) {
      list = list.filter((v) => {
        const hay = `${v.title} ${v.format} ${v.categoryName} ${v.softwareNote} ${v.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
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
  }, [publicVectors, formatFilter, categoryFilter, searchTerm, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredVectors.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedVectors = filteredVectors.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSelectFormat = (fmt: 'ALL' | VectorFormat) => {
    setFormatFilter(fmt);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (fmt === 'ALL') next.delete('format');
    else next.set('format', fmt.toLowerCase());
    setSearchParams(next, { replace: true });
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        { '@type': 'ListItem', position: 2, name: 'CDR & Vector Files', item: `${origin}/vectors` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Free CDR & Editable Vector Files | PNGbin',
      description:
        'Download free CorelDRAW (.CDR), Illustrator (.AI), EPS, SVG, PDF, and print-ready editable vector files on PNGbin.com.',
      url: `${origin}/vectors`,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SeoHead
        title="Free CDR & Vector Files Download (CDR, AI, EPS, SVG) | PNGbin"
        description="Browse and download free editable CorelDRAW (.cdr), Adobe Illustrator (.ai), EPS, SVG, and PDF vector templates with instant preview on PNGbin.com."
        canonicalPath="/vectors"
        keywords="free cdr files, coreldraw vector download, free vector files, eps download, svg vector templates, ai vector graphics"
        jsonLd={jsonLd}
      />

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
            <Link to="/" className="hover:text-blue-600">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-medium">CDR &amp; Vector Files</span>
          </nav>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Free CDR &amp; Editable Vector Files
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Download editable CorelDRAW (.CDR), Adobe Illustrator (.AI), EPS, SVG, and print-ready PDF vector templates for free.
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-500">
          {filteredVectors.length} {filteredVectors.length === 1 ? 'vector file' : 'vector files'}
        </div>
      </div>

      {/* Format Tabs + Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {FORMAT_TABS.map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => handleSelectFormat(fmt)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                formatFilter === fmt
                  ? fmt === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {fmt === 'ALL' ? 'All Formats' : `.${fmt} Files`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search CDR, logo, wedding, Islamic..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter vectors by category"
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular' | 'title')}
            aria-label="Sort vector files"
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="latest">Sort: Latest Uploads</option>
            <option value="popular">Sort: Most Downloaded</option>
            <option value="title">Sort: Title A–Z</option>
          </select>
        </div>
      </div>

      <AdSlot placement="homepage" className="mb-8" />

      {paginatedVectors.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {paginatedVectors.map((vec) => (
            <VectorCard key={vec.id} vector={vec} />
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <FileCode2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            No matching vector files found
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Try switching the format filter or clearing your search query.
          </p>
          <button
            type="button"
            onClick={() => {
              handleSelectFormat('ALL');
              setCategoryFilter('all');
              setSearchTerm('');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="px-3 text-xs font-mono tabular-nums text-slate-600">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
