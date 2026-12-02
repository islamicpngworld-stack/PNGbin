import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { formatNumber } from '../lib/utils.ts';
import { SeoHead } from '../components/SeoHead.tsx';

export const CategoriesPage: React.FC = () => {
  const { categories, publicImages } = useCatalog();
  const [filter, setFilter] = useState('');

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const img of publicImages) {
      map.set(img.categoryId, (map.get(img.categoryId) || 0) + 1);
    }
    return map;
  }, [publicImages]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [categories, filter]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pngbin.com';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <SeoHead
        title="All PNG Categories – Browse Transparent Graphics | PNGbin"
        description="Explore all transparent PNG categories on PNGbin including Islamic, Nature, Animals, Technology, Food, Business, 3D, and more."
        canonicalPath="/categories"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'PNG Categories',
          url: `${origin}/categories`,
          description: 'Explore organized transparent PNG categories on PNGbin.com.',
        }}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            PNG Categories
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Browse all {categories.length} organized transparent PNG collections for web design, presentations, and print layouts.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter categories..."
            aria-label="Filter categories"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map((cat) => {
          const count = counts.get(cat.id) || 0;
          return (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-blue-600/50 hover:shadow-md transition-all"
            >
              <div>
                <div className="aspect-[16/10] checkerboard-bg rounded-lg border border-slate-100 flex items-center justify-center p-4 mb-4 overflow-hidden">
                  {cat.thumbnail ? (
                    <img
                      src={cat.thumbnail}
                      alt={cat.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="font-display font-bold text-lg text-slate-300">PNG</span>
                  )}
                </div>

                <h2 className="font-display text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {cat.name}
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                  {cat.description || `Explore free ${cat.name} assets with transparent backgrounds.`}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono tabular-nums text-slate-500">
                  {formatNumber(count)} {count === 1 ? 'PNG' : 'PNGs'}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                  Explore
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
