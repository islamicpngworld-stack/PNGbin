import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Search, ArrowRight } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';

interface SearchBarProps {
  initialQuery?: string;
  size?: 'lg' | 'md';
  placeholder?: string;
  onSearchSubmit?: (query: string) => void;
}

const POPULAR_KEYWORDS = ['Mosque', 'Lotus', 'Laptop', 'Trophy', '3D Cube', 'Frame'];

export const SearchBar: React.FC<SearchBarProps> = ({
  initialQuery = '',
  size = 'lg',
  placeholder = 'Search transparent PNGs (e.g., mosque, flower, laptop, 3d)...',
  onSearchSubmit,
}) => {
  const { publicImages, categories } = useCatalog();
  const navigate = useNavigate();

  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { images: [], categories: [] };
    const matchedCats = categories
      .filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q))
      .slice(0, 3);
    const matchedImgs = publicImages
      .filter(
        (img) =>
          img.title.toLowerCase().includes(q) ||
          img.categoryName.toLowerCase().includes(q) ||
          img.tags.some((t) => t.includes(q))
      )
      .slice(0, 5);
    return { images: matchedImgs, categories: matchedCats };
  }, [query, categories, publicImages]);

  const executeSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 5));
    setOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(clean);
    } else {
      navigate(`/search?q=${encodeURIComponent(clean)}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const isLarge = size === 'lg';

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center bg-white border border-slate-200 rounded-xl shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all ${
          isLarge ? 'p-1.5 sm:p-2' : 'p-1'
        }`}
      >
        <Search className={`text-slate-400 shrink-0 ml-3 ${isLarge ? 'w-5 h-5' : 'w-4 h-4'}`} />
        <input
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search transparent PNG images"
          className={`w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none px-3 ${
            isLarge ? 'py-2.5 text-base' : 'py-1.5 text-sm'
          }`}
        />
        <button
          type="submit"
          className={`bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isLarge ? 'px-5 sm:px-7 py-2.5 sm:py-3 text-sm sm:text-base' : 'px-4 py-2 text-xs'
          }`}
        >
          Search PNGs
        </button>
      </form>

      {open && (query.trim().length > 0 || recentSearches.length > 0) && (
        <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden text-left">
          {query.trim().length > 0 ? (
            <div className="p-2">
              {suggestions.categories.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400">
                    Categories
                  </div>
                  {suggestions.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/category/${cat.slug}`);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm text-slate-800 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      <span>{cat.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}

              {suggestions.images.length > 0 ? (
                <div>
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400">
                    Matching PNG Images
                  </div>
                  {suggestions.images.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(`/${img.categorySlug}/${img.slug}/`);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-md checkerboard-sm border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={img.thumbnailPath}
                          alt={img.altText}
                          className="w-7 h-7 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {img.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {img.categoryName} · {img.width}×{img.height} px
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                suggestions.categories.length === 0 && (
                  <button
                    type="button"
                    onClick={() => executeSearch(query)}
                    className="w-full px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                  >
                    Search catalog for “{query.trim()}”
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="p-2">
              {recentSearches.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-xs font-semibold text-slate-400">
                    Recent Searches
                  </div>
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="px-3 pt-2 pb-1 text-xs font-semibold text-slate-400">
                Popular Keywords
              </div>
              <div className="px-3 pb-2 flex flex-wrap gap-2">
                {POPULAR_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => executeSearch(kw)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-md transition-colors cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
