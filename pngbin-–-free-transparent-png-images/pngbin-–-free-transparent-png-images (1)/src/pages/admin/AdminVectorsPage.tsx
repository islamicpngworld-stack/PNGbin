import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  ExternalLink,
  Search,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useCatalog } from '../../contexts/CatalogContext.tsx';
import { formatBytes, formatNumber, parseTagsInput, slugify } from '../../lib/utils.ts';
import { ImageStatus, VectorFile, VectorFormat } from '../../types.ts';
import { AdminLayout } from '../../components/AdminLayout.tsx';

export const AdminVectorsPage: React.FC = () => {
  const { getIdToken } = useAuth();
  const { vectors, categories, updateVectorRecord, deleteVectorRecord } = useCatalog();

  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | VectorFormat>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [editing, setEditing] = useState<VectorFile | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editCatId, setEditCatId] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editSoftwareNote, setEditSoftwareNote] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSeoTitle, setEditSeoTitle] = useState('');
  const [editSeoDesc, setEditSeoDesc] = useState('');
  const [editStatus, setEditStatus] = useState<ImageStatus>('published');
  const [replacementVector, setReplacementVector] = useState<File | null>(null);
  const [replacementPreview, setReplacementPreview] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vectors.filter((v) => {
      if (formatFilter !== 'all' && v.format !== formatFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (q) {
        const hay = `${v.title} ${v.slug} ${v.format} ${v.categoryName} ${v.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vectors, search, formatFilter, statusFilter]);

  const openEditor = (vec: VectorFile) => {
    setEditing(vec);
    setEditTitle(vec.title);
    setEditSlug(vec.slug);
    setEditCatId(vec.categoryId);
    setEditTags(vec.tags.join(', '));
    setEditSoftwareNote(vec.softwareNote);
    setEditDesc(vec.description);
    setEditSeoTitle(vec.seoTitle);
    setEditSeoDesc(vec.seoDescription);
    setEditStatus(vec.status);
    setReplacementVector(null);
    setReplacementPreview(null);
    setFeedback(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);

    try {
      const cat = categories.find((c) => c.id === editCatId) || categories[0];
      const updates: Partial<VectorFile> = {
        title: editTitle.trim(),
        slug: slugify(editSlug || editTitle),
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        tags: parseTagsInput(editTags),
        softwareNote: editSoftwareNote.trim(),
        description: editDesc.trim(),
        seoTitle: editSeoTitle.trim(),
        seoDescription: editSeoDesc.trim(),
        status: editStatus,
      };

      if (replacementVector) {
        const token = await getIdToken();
        if (!token) throw new Error('Authentication expired.');
        const fd = new FormData();
        fd.append('vectorFile', replacementVector);
        if (replacementPreview) {
          fd.append('previewFile', replacementPreview);
        }
        fd.append('customSlug', updates.slug || editTitle);
        fd.append('maxSizeMb', '50');
        const res = await fetch('/api/upload-vector', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to replace vector file.');
        updates.filePath = data.filePath;
        updates.previewPath = data.previewPath;
        updates.format = data.format;
        updates.originalFilename = data.originalFilename;
        updates.fileSize = data.fileSize;
      }

      await updateVectorRecord(editing.id, updates);
      setEditing(null);
      setFeedback('Vector file updated successfully.');
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Manage CDR & Vector Files">
      <div className="space-y-6">
        {feedback && !editing && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {feedback}
          </div>
        )}

        {/* Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search CDR, title, tag..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'all' | VectorFormat)}
              aria-label="Filter by vector format"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Formats</option>
              <option value="CDR">.CDR</option>
              <option value="AI">.AI</option>
              <option value="EPS">.EPS</option>
              <option value="SVG">.SVG</option>
              <option value="PDF">.PDF</option>
              <option value="ZIP">.ZIP</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
              aria-label="Filter by status"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <Link
            to="/admin/upload-vector"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload CDR / Vector
          </Link>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Vector Design</th>
                  <th className="py-3 px-4 font-semibold">Format</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">File Size</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Downloads</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((vec) => (
                  <tr key={vec.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg checkerboard-sm border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                          <img
                            src={vec.previewPath}
                            alt={vec.title}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                            {vec.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate max-w-[240px]">
                            /vectors/{vec.slug}/
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 text-[11px] font-mono font-bold text-white bg-slate-900 rounded">
                        .{vec.format}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{vec.categoryName}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {formatBytes(vec.fileSize)}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={vec.isStarterSeed}
                        onClick={() =>
                          void updateVectorRecord(vec.id, {
                            status: vec.status === 'published' ? 'draft' : 'published',
                          })
                        }
                        className={`text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                          vec.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {vec.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatNumber(vec.downloads)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={vec.isStarterSeed}
                          onClick={() => openEditor(vec)}
                          title="Edit Vector"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer disabled:opacity-40"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/vectors/${vec.slug}/`}
                          target="_blank"
                          title="Open Public Page"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={vec.isStarterSeed}
                          onClick={() => void deleteVectorRecord(vec)}
                          title="Delete Vector"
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
              No vector files match your current filters.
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
                Edit Vector Details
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
                    Software Compatibility Note
                  </label>
                  <input
                    type="text"
                    value={editSoftwareNote}
                    onChange={(e) => setEditSoftwareNote(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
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
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ImageStatus)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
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
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {replacementVector ? replacementVector.name : 'Replace Vector File (.cdr/.ai/.eps/.svg)'}
                    <input
                      type="file"
                      accept=".cdr,.ai,.eps,.svg,.pdf,.zip"
                      className="hidden"
                      onChange={(e) => setReplacementVector(e.target.files?.[0] || null)}
                    />
                  </label>
                  {replacementVector && (
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:underline cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {replacementPreview ? replacementPreview.name : 'Attach Preview Thumbnail'}
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp"
                        className="hidden"
                        onChange={(e) => setReplacementPreview(e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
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
