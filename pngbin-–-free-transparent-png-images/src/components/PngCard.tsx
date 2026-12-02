import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Image as ImageIcon } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { formatBytes } from '../lib/utils.ts';
import { PngImage } from '../types.ts';

interface PngCardProps {
  image: PngImage;
}

export const PngCard: React.FC<PngCardProps> = ({ image }) => {
  const { recordDownloadAndTrigger } = useCatalog();
  const [imgError, setImgError] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const detailUrl = `/${image.categorySlug}/${image.slug}/`;

  const handleQuickDownload = async () => {
    await recordDownloadAndTrigger(image);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 1600);
  };

  return (
    <article className="group bg-white border border-slate-200 hover:border-blue-300 rounded-xl overflow-hidden flex flex-col transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={detailUrl}
        className="relative aspect-[4/3] checkerboard-bg border-b border-slate-100 flex items-center justify-center p-3.5 overflow-hidden"
        aria-label={`View ${image.title}`}
      >
        {!imgError ? (
          <img
            src={image.thumbnailPath}
            alt={image.altText || image.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 gap-2">
            <ImageIcon className="w-8 h-8" />
            <span className="text-xs font-medium text-slate-500 text-center px-4">
              {image.title}
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link to={detailUrl} className="block">
            <h3 className="font-display text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
              {image.title}
            </h3>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <Link
              to={`/category/${image.categorySlug}`}
              className="font-medium text-slate-700 hover:text-blue-600 transition-colors"
            >
              {image.categoryName}
            </Link>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {image.width}×{image.height}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(image.fileSize)}</span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleQuickDownload()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloaded ? 'Downloading...' : 'Download PNG'}
          </button>
          <Link
            to={detailUrl}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Details
          </Link>
        </div>
      </div>
    </article>
  );
};
