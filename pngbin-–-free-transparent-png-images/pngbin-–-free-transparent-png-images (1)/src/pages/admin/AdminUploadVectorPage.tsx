import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  ImagePlus,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useCatalog } from '../../contexts/CatalogContext.tsx';
import { formatBytes, parseTagsInput, slugify } from '../../lib/utils.ts';
import { ImageStatus, VectorFormat } from '../../types.ts';
import { AdminLayout } from '../../components/AdminLayout.tsx';

function detectFormatFromName(name: string): VectorFormat | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.cdr')) return 'CDR';
  if (lower.endsWith('.ai')) return 'AI';
  if (lower.endsWith('.eps')) return 'EPS';
  if (lower.endsWith('.svg')) return 'SVG';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.zip')) return 'ZIP';
  return null;
}

function cleanVectorTitle(name: string): string {
  return name
    .replace(/\.(cdr|ai|eps|svg|pdf|zip)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function defaultSoftwareNote(fmt: VectorFormat | null): string {
  switch (fmt) {
    case 'CDR':
      return 'CorelDRAW (.CDR) Editable Source File · Print & Cut Ready';
    case 'AI':
      return 'Adobe Illustrator (.AI) Editable Vector Layers';
    case 'EPS':
      return 'Encapsulated PostScript (.EPS) · Universal Vector Software Compatible';
    case 'SVG':
      return 'Scalable Vector Graphics (.SVG) · CorelDRAW, Illustrator, Inkscape & Web Ready';
    case 'PDF':
      return 'Print-Ready Vector PDF · High-Resolution Editable Paths';
    case 'ZIP':
      return 'Vector Design Bundle (.ZIP) · Contains Editable Source Assets';
    default:
      return 'Editable Vector Design File';
  }
}

export const AdminUploadVectorPage: React.FC = () => {
  const { getIdToken } = useAuth();
  const { categories, createVectorRecord } = useCatalog();

  const vectorInputRef = useRef<HTMLInputElement>(null);
  const previewInputRef = useRef<HTMLInputElement>(null);

  const [vectorFile, setVectorFile] = useState<File | null>(null);
  const [detectedFormat, setDetectedFormat] = useState<VectorFormat | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [tagsInput, setTagsInput] = useState('');
  const [softwareNote, setSoftwareNote] = useState('');
  const [description, setDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState<ImageStatus>('published');

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadedSlug, setUploadedSlug] = useState<string | null>(null);

  const effectiveCatId = categoryId || categories[0]?.id || '';

  const handleVectorPick = (file: File) => {
    setErrorMsg(null);
    setUploadedSlug(null);
    const fmt = detectFormatFromName(file.name);
    if (!fmt) {
      setErrorMsg('Unsupported file type. Please choose a .CDR, .AI, .EPS, .SVG, .PDF, or .ZIP file.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setErrorMsg('Vector file exceeds the 50 MB upload limit.');
      return;
    }

    setVectorFile(file);
    setDetectedFormat(fmt);

    const baseTitle = cleanVectorTitle(file.name) || `${fmt} Vector Design`;
    const nextSlug = slugify(baseTitle);
    setTitle(baseTitle);
    setSlug(nextSlug);
    setTagsInput(
      [
        ...baseTitle
          .toLowerCase()
          .split(' ')
          .filter((w) => w.length > 2)
          .slice(0, 5),
        fmt.toLowerCase(),
        'vector',
      ].join(', ')
    );
    setSoftwareNote(defaultSoftwareNote(fmt));
    setDescription(
      `Free downloadable ${baseTitle} (${fmt} vector format). Clean editable paths ready for print, signage, and graphic layout projects.`
    );
    setSeoTitle(`${baseTitle} (${fmt} File) – Free Download | PNGbin`);
    setSeoDescription(
      `Download free editable ${baseTitle} in .${fmt.toLowerCase()} format on PNGbin.com.`
    );

    if (fmt === 'SVG' && !previewFile) {
      if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handlePreviewPick = (file: File) => {
    setErrorMsg(null);
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setPreviewFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setVectorFile(null);
    setDetectedFormat(null);
    setPreviewFile(null);
    setPreviewUrl('');
    setTitle('');
    setSlug('');
    setTagsInput('');
    setSoftwareNote('');
    setDescription('');
    setSeoTitle('');
    setSeoDescription('');
    setProgress(0);
    setErrorMsg(null);
    setUploadedSlug(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!vectorFile || !detectedFormat) {
      setErrorMsg('Please select a .CDR, .AI, .EPS, .SVG, .PDF, or .ZIP vector file first.');
      return;
    }
    if (detectedFormat !== 'SVG' && !previewFile) {
      setErrorMsg(
        `Please upload a preview image (PNG, JPG, or WebP) for this .${detectedFormat} file so visitors can see the design before downloading.`
      );
      return;
    }

    const token = await getIdToken();
    if (!token) {
      setErrorMsg('Authentication session expired. Please sign in again.');
      return;
    }

    const cat = categories.find((c) => c.id === effectiveCatId) || categories[0];
    if (!cat) {
      setErrorMsg('Please select a valid category.');
      return;
    }

    setUploading(true);
    setProgress(5);

    try {
      const uploaded = await new Promise<{
        filePath: string;
        previewPath: string;
        format: VectorFormat;
        originalFilename: string;
        fileSize: number;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/upload-vector');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            setProgress(Math.min(90, Math.round((evt.loaded / evt.total) * 90)));
          }
        };

        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(parsed);
            } else {
              reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
            }
          } catch {
            reject(new Error(`Server error (${xhr.status})`));
          }
        };

        xhr.onerror = () => reject(new Error('Network error while uploading vector file.'));

        const fd = new FormData();
        fd.append('vectorFile', vectorFile);
        if (previewFile) {
          fd.append('previewFile', previewFile);
        }
        fd.append('customSlug', slug || title);
        fd.append('maxSizeMb', '50');
        xhr.send(fd);
      });

      setProgress(95);
      const cleanSlug = slugify(slug || title);

      await createVectorRecord({
        title: title.trim() || `${uploaded.format} Vector Design`,
        slug: cleanSlug,
        description: description.trim(),
        format: uploaded.format,
        filePath: uploaded.filePath,
        previewPath: uploaded.previewPath,
        originalFilename: uploaded.originalFilename,
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        tags: parseTagsInput(tagsInput),
        fileSize: uploaded.fileSize,
        softwareNote: softwareNote.trim() || defaultSoftwareNote(uploaded.format),
        seoTitle: seoTitle.trim() || `${title.trim()} (${uploaded.format}) | PNGbin`,
        seoDescription: seoDescription.trim(),
        status: status === 'scheduled' ? 'published' : status,
      });

      setProgress(100);
      setUploadedSlug(cleanSlug);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Vector upload failed.');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminLayout title="Upload CDR / Vector File">
      <div className="max-w-4xl space-y-6">
        {uploadedSlug && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-emerald-900">
                  Vector File Uploaded &amp; Published!
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">
                  Your {detectedFormat} file is now live for visitors to preview and download.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/vectors/${uploadedSlug}/`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                View Public Page
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-lg cursor-pointer"
              >
                Upload Another
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Vector Source File + Preview Image */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Vector File Picker */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) {
                  handleVectorPick(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => vectorInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[210px] ${
                dragActive
                  ? 'border-blue-600 bg-blue-50'
                  : vectorFile
                  ? 'border-emerald-400 bg-emerald-50/40'
                  : 'border-slate-300 bg-white hover:border-blue-500'
              }`}
            >
              <input
                ref={vectorInputRef}
                type="file"
                accept=".cdr,.ai,.eps,.svg,.pdf,.zip"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleVectorPick(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
              />
              {vectorFile ? (
                <div className="space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-900 text-white font-mono text-xs font-bold">
                    .{detectedFormat}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 break-all px-2">
                    {vectorFile.name}
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    {formatBytes(vectorFile.size)} · Click to replace file
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadCloud className="w-9 h-9 text-blue-600 mx-auto" />
                  <div className="font-display text-sm font-bold text-slate-900">
                    1. Select CDR / Vector File
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Supports .CDR (CorelDRAW), .AI, .EPS, .SVG, .PDF, or .ZIP bundles up to 50 MB.
                  </p>
                </div>
              )}
            </div>

            {/* Preview Image Picker */}
            <div
              onClick={() => previewInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[210px] ${
                previewFile || (detectedFormat === 'SVG' && previewUrl)
                  ? 'border-blue-400 bg-white'
                  : 'border-slate-300 bg-white hover:border-blue-500'
              }`}
            >
              <input
                ref={previewInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handlePreviewPick(e.target.files[0]);
                    e.target.value = '';
                  }
                }}
              />
              {previewUrl ? (
                <div className="space-y-2 w-full flex flex-col items-center">
                  <div className="h-28 w-full checkerboard-bg rounded-xl border border-slate-200 p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={previewUrl}
                      alt="Vector preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="text-xs font-medium text-slate-700">
                    {previewFile
                      ? `${previewFile.name} (${formatBytes(previewFile.size)})`
                      : 'Auto-rendered SVG preview (or click to upload custom PNG/JPG)'}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <ImagePlus className="w-9 h-9 text-slate-400 mx-auto" />
                  <div className="font-display text-sm font-bold text-slate-900">
                    2. Upload Preview Thumbnail{' '}
                    {detectedFormat && detectedFormat !== 'SVG' && (
                      <span className="text-red-600">*</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs">
                    {detectedFormat === 'SVG'
                      ? 'Optional for SVG (auto-rendered if omitted). Upload PNG/JPG/WebP for a custom thumbnail.'
                      : 'Required for .CDR / .AI / .EPS / .PDF / .ZIP so visitors can preview the design (PNG, JPG, or WebP).'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Details & SEO Metadata */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <FileCode2 className="w-4 h-4 text-blue-600" />
              <h2 className="font-display text-sm font-bold text-slate-900">
                Design Details &amp; SEO Metadata
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Royal Wedding Invitation Card CDR"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  placeholder="royal-wedding-invitation-card-cdr"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={effectiveCatId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Software / Version Compatibility
                </label>
                <input
                  type="text"
                  value={softwareNote}
                  onChange={(e) => setSoftwareNote(e.target.value)}
                  placeholder="e.g. CorelDRAW X7 / 2020+ Editable"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="cdr, coreldraw, wedding card, islamic, vector"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  SEO Title
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Publish Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ImageStatus)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="published">Publish Immediately</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  SEO Meta Description
                </label>
                <input
                  type="text"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Progress + Submit */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{uploading ? 'Uploading & verifying vector file...' : 'Ready to publish'}</span>
                  <span className="font-mono tabular-nums">{progress}%</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading || !vectorFile}
                className="px-6 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
              >
                {uploading ? 'Uploading...' : 'Upload & Publish Vector'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};
