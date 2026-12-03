import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  ExternalLink,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useCatalog } from '../../contexts/CatalogContext.tsx';
import { formatBytes, formatNumber, parseTagsInput, slugify } from '../../lib/utils.ts';
import { ImageStatus, PngImage } from '../../types.ts';
import { AdminLayout } from '../../components/AdminLayout.tsx';

export const AdminImagesPage: React.FC = () => {
  const { getIdToken } = useAuth();
  const {
    images,
    categories,
    siteConfig,
    updateImageRecord,
    deleteImageRecord,
    bulkDeleteImages,
  } = useCatalog();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'scheduled' | 'featured'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<PngImage | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCatId, setEditCatId] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editSeoTitle, setEditSeoTitle] = useState('');
  const [editSeoDesc, setEditSeoDesc] = useState('');
  const [editStatus, setEditStatus] = useState<ImageStatus>('published');
  const [editScheduledAt, setEditScheduledAt] = useState('');
  const [editFeatured, setEditFeatured] = useState(false);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return images.filter((img) => {
      if (categoryFilter !== 'all' && img.categoryId !== categoryFilter) return false;
      if (statusFilter === 'featured' && !img.isFeatured) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'featured' &&
        img.status !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${img.title} ${img.slug} ${img.categoryName} ${img.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [images, search, categoryFilter, statusFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((i) => i.id)));
    }
  };

  const openEditor = (img: PngImage) => {
    setEditing(img);
    setEditTitle(img.title);
    setEditSlug(img.slug);
    setEditDesc(img.description);
    setEditCatId(img.categoryId);
    setEditTags(img.tags.join(', '));
    setEditAlt(img.altText);
    setEditSeoTitle(img.seoTitle);
    setEditSeoDesc(img.seoDescription);
    setEditStatus(img.status);
    setEditScheduledAt(
      img.scheduledAt ? img.scheduledAt.toISOString().slice(0, 16) : ''
    );
    setEditFeatured(img.isFeatured);
    setReplacementFile(null);
    setFeedback(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);

    try {
      const cat = categories.find((c) => c.id === editCatId) || categories[0];
      const updates: Partial<PngImage> = {
        title: editTitle.trim(),
        slug: slugify(editSlug || editTitle),
        description: editDesc.trim(),
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        tags: parseTagsInput(editTags),
        altText: editAlt.trim() || editTitle.trim(),
        seoTitle: editSeoTitle.trim(),
        seoDescription: editSeoDesc.trim(),
        status: editStatus,
        scheduledAt:
          editStatus === 'scheduled' && editScheduledAt
            ? new Date(editScheduledAt)
            : null,
        isFeatured: editFeatured,
      };

      if (replacementFile) {
        const token = await getIdToken();
        if (!token) throw new Error('Authentication expired.');
        const fd = new FormData();
        fd.append('file', replacementFile);
        fd.append('customSlug', updates.slug || editTitle);
        fd.append('maxSizeMb', String(siteConfig.maxUploadMb));
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to replace PNG file.');
        updates.imagePath = data.imagePath;
        updates.thumbnailPath = data.thumbnailPath;
        updates.width = data.width;
        updates.height = data.height;
        updates.fileSize = data.fileSize;
        updates.fileType = data.fileType;
      }

      await updateImageRecord(editing.id, updates);
      setEditing(null);
      setFeedback('Image updated successfully.');
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkDelete = async () => {
    const targets = images.filter((i) => selectedIds.has(i.id) && !i.isStarterSeed);
    if (targets.length === 0) return;
    await bulkDeleteImages(targets);
    setSelectedIds(new Set());
  };

  return (
    <AdminLayout title="Manage PNG Images">
      <div className="space-y-6">
        {feedback && !editing && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {feedback}
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, tag, or slug..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'all' | 'published' | 'draft' | 'scheduled' | 'featured'
                )
              }
              aria-label="Filter by status"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="featured">Featured Only</option>
            </select>
          </div>

          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={() => void handleBulkDelete()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Selected ({selectedIds.size})
            </button>
          )}
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && selectedIds.size === filtered.length}
                      onChange={toggleSelectAll}
                      aria-label="Select all images"
                    />
                  </th>
                  <th className="py-3 px-4 font-semibold">PNG Image</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Specs</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Downloads</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((img) => (
                  <tr key={img.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(img.id)}
                        onChange={() => toggleSelect(img.id)}
                        aria-label={`Select ${img.title}`}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg checkerboard-sm border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                          <img
                            src={img.thumbnailPath}
                            alt={img.altText}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                            {img.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate max-w-[240px]">
                            /{img.categorySlug}/{img.slug}/
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{img.categoryName}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {img.width}×{img.height} · {formatBytes(img.fileSize)}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={img.isStarterSeed}
                        onClick={() =>
                          void updateImageRecord(img.id, {
                            status: img.status === 'published' ? 'draft' : 'published',
                          })
                        }
                        className={`text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                          img.status === 'published'
                            ? 'text-emerald-700'
                            : img.status === 'scheduled'
                            ? 'text-blue-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {img.status === 'published'
                          ? 'Published'
                          : img.status === 'scheduled'
                          ? 'Scheduled'
                          : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatNumber(img.downloads)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={img.isStarterSeed}
                          onClick={() =>
                            void updateImageRecord(img.id, { isFeatured: !img.isFeatured })
                          }
                          title={img.isFeatured ? 'Remove Featured' : 'Mark Featured'}
                          className={`p-1.5 rounded-lg cursor-pointer disabled:opacity-40 ${
                            img.isFeatured
                              ? 'text-amber-500 bg-amber-50'
                              : 'text-slate-400 hover:text-amber-500'
                          }`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          type="button"
                          disabled={img.isStarterSeed}
                          onClick={() => openEditor(img)}
                          title="Edit PNG"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer disabled:opacity-40"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/${img.categorySlug}/${img.slug}/`}
                          target="_blank"
                          title="Open Detail Page"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={img.isStarterSeed}
                          onClick={() => void deleteImageRecord(img)}
                          title="Delete PNG"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-10 text-center text-xs text-slate-500">
              No PNG images match your current filters.
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Edit PNG Details
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedback && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {feedback}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={editSlug}
                    onChange={(e) => setEditSlug(slugify(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editCatId}
                    onChange={(e) => setEditCatId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SEO Title
                  </label>
                  <input
                    type="text"
                    value={editSeoTitle}
                    onChange={(e) => setEditSeoTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alt Text
                  </label>
                  <input
                    type="text"
                    value={editAlt}
                    onChange={(e) => setEditAlt(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SEO Meta Description
                  </label>
                  <input
                    type="text"
                    value={editSeoDesc}
                    onChange={(e) => setEditSeoDesc(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ImageStatus)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                {editStatus === 'scheduled' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Scheduled Publish Time
                    </label>
                    <input
                      type="datetime-local"
                      value={editScheduledAt}
                      onChange={(e) => setEditScheduledAt(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                )}
                <div className="sm:col-span-2 flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFeatured}
                      onChange={(e) => setEditFeatured(e.target.checked)}
                    />
                    Featured PNG Image
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {replacementFile ? replacementFile.name : 'Replace PNG File'}
                    <input
                      type="file"
                      accept=".png,image/png"
                      className="hidden"
                      onChange={(e) => setReplacementFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
