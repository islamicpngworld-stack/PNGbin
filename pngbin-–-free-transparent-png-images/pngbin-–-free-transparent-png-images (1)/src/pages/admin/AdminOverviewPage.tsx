import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useCatalog } from '../../contexts/CatalogContext.tsx';
import { formatBytes, formatNumber } from '../../lib/utils.ts';
import { AdminLayout } from '../../components/AdminLayout.tsx';

export const AdminOverviewPage: React.FC = () => {
  const { images, vectors, categories, downloads, activityLogs, seeding, syncStarterCatalogToFirestore } = useCatalog();

  const stats = useMemo(() => {
    const published = images.filter((i) => i.status === 'published').length;
    const drafts = images.filter((i) => i.status === 'draft' || i.status === 'scheduled').length;
    const totalDownloads =
      images.reduce((acc, i) => acc + (i.downloads || 0), 0) +
      vectors.reduce((acc, v) => acc + (v.downloads || 0), 0);

    const now = Date.now();
    const dayMs = 86_400_000;
    const dailyCount = downloads.filter((d) => now - d.downloadedAt.getTime() <= dayMs).length;
    const weeklyCount = downloads.filter((d) => now - d.downloadedAt.getTime() <= 7 * dayMs).length;
    const monthlyCount = downloads.filter((d) => now - d.downloadedAt.getTime() <= 30 * dayMs).length;

    return {
      total: images.length,
      vectorsTotal: vectors.length,
      published,
      drafts,
      categoriesCount: categories.length,
      totalDownloads,
      dailyCount,
      weeklyCount,
      monthlyCount,
    };
  }, [images, vectors, categories, downloads]);

  const topImages = useMemo(
    () => [...images].sort((a, b) => b.downloads - a.downloads).slice(0, 6),
    [images]
  );

  const popularCategories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; downloads: number }>();
    for (const cat of categories) {
      map.set(cat.id, { name: cat.name, count: 0, downloads: 0 });
    }
    for (const img of images) {
      const entry = map.get(img.categoryId);
      if (entry) {
        entry.count += 1;
        entry.downloads += img.downloads || 0;
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.downloads - a.downloads)
      .slice(0, 6);
  }, [categories, images]);

  const maxCatDl = Math.max(1, ...popularCategories.map((c) => c.downloads));
  const recentUploads = useMemo(() => images.slice(0, 5), [images]);
  const hasStarterOnly = images.some((i) => i.isStarterSeed);

  return (
    <AdminLayout title="Overview & Analytics">
      <div className="space-y-8">
        {hasStarterOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-blue-900">
              <span className="font-semibold">Starter catalog ready:</span> Sync the 20 starter categories and transparent PNGs to your Firestore database if not yet initialized.
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void syncStarterCatalogToFirestore()}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {seeding ? 'Syncing...' : 'Sync Starter Catalog'}
            </button>
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Total PNG Images</div>
            <div className="font-display text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.total)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">CDR &amp; Vectors</div>
            <div className="font-display text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.vectorsTotal)}
            </div>
            <Link to="/admin/upload-vector" className="text-[11px] font-semibold text-blue-600 hover:underline mt-1 inline-block">
              Upload CDR / Vector →
            </Link>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Published Images</div>
            <div className="font-display text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.published)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Drafts &amp; Scheduled</div>
            <div className="font-display text-2xl font-bold text-amber-600 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.drafts)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Total Categories</div>
            <div className="font-display text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.categoriesCount)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Total Downloads</div>
            <div className="font-display text-2xl font-bold text-blue-600 font-mono tabular-nums mt-1.5">
              {formatNumber(stats.totalDownloads)}
            </div>
          </div>
        </div>

        {/* Download Analytics Period Breakdown & Popular Categories */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Download Activity Windows
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live tracked download events across public PNG pages.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-2.5 border-b border-slate-100 text-sm">
                <span className="text-slate-600">Last 24 Hours (Daily)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatNumber(stats.dailyCount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 border-b border-slate-100 text-sm">
                <span className="text-slate-600">Last 7 Days (Weekly)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatNumber(stats.weeklyCount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 border-b border-slate-100 text-sm">
                <span className="text-slate-600">Last 30 Days (Monthly)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatNumber(stats.monthlyCount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-600">All-Time Catalog Downloads</span>
                <span className="font-mono tabular-nums font-bold text-blue-600">
                  {formatNumber(stats.totalDownloads)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Most Popular Categories
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Top categories ranked by cumulative PNG downloads.
              </p>
            </div>

            <div className="space-y-3">
              {popularCategories.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {cat.name} <span className="text-slate-400">({cat.count} files)</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-700">
                      {formatNumber(cat.downloads)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${Math.max(4, Math.round((cat.downloads / maxCatDl) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Most Downloaded & Recent Uploads */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Most Downloaded PNGs
              </h2>
              <Link to="/admin/images" className="text-xs font-semibold text-blue-600 hover:underline">
                Manage All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Image</th>
                    <th className="py-2.5 px-4 font-semibold">Category</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Downloads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topImages.map((img) => (
                    <tr key={img.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded checkerboard-sm border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                            <img src={img.thumbnailPath} alt={img.altText} className="max-h-full max-w-full object-contain" />
                          </div>
                          <span className="font-medium text-slate-900 truncate max-w-[220px]">
                            {img.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{img.categoryName}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatNumber(img.downloads)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recently Uploaded
              </h2>
              <Link to="/admin/upload" className="text-xs font-semibold text-blue-600 hover:underline">
                Upload More
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentUploads.map((img) => (
                <div key={img.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded checkerboard-sm border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                      <img src={img.thumbnailPath} alt={img.altText} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">{img.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {img.width}×{img.height} · {formatBytes(img.fileSize)} · {img.status}
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/${img.categorySlug}/${img.slug}/`}
                    target="_blank"
                    className="p-1.5 text-slate-400 hover:text-blue-600 shrink-0"
                    title="View Public Page"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Admin Activity Logs */}
        {activityLogs.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Admin Activity Logs
              </h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {activityLogs.slice(0, 12).map((log) => (
                <div key={log.id} className="px-6 py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">{log.action}</span>
                    <span className="text-slate-500"> · {log.details || log.targetType}</span>
                  </div>
                  <div className="text-slate-400 font-mono shrink-0">
                    {log.adminEmail} · {log.createdAt.toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
