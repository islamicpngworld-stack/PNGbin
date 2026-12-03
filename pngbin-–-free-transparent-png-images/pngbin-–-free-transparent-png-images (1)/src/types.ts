export type AdminRole = 'super_admin' | 'editor';
export type ImageStatus = 'published' | 'draft' | 'scheduled';

export interface AdminUser {
  id: string;
  uid: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  thumbnail: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  createdAt: Date;
}

export interface PngImage {
  id: string;
  title: string;
  slug: string;
  description: string;
  imagePath: string;
  thumbnailPath: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  width: number;
  height: number;
  fileSize: number;
  fileType: string;
  altText: string;
  seoTitle: string;
  seoDescription: string;
  status: ImageStatus;
  scheduledAt: Date | null;
  isFeatured: boolean;
  downloads: number;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
  isStarterSeed?: boolean;
}

export type VectorFormat = 'CDR' | 'AI' | 'EPS' | 'SVG' | 'PDF' | 'ZIP';

export interface VectorFile {
  id: string;
  title: string;
  slug: string;
  description: string;
  format: VectorFormat;
  filePath: string;
  previewPath: string;
  originalFilename: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  fileSize: number;
  softwareNote: string;
  seoTitle: string;
  seoDescription: string;
  status: ImageStatus;
  downloads: number;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
  isStarterSeed?: boolean;
}

export type AdPlacementKey =
  | 'header'
  | 'homepage'
  | 'sidebar'
  | 'in_grid'
  | 'detail'
  | 'download';

export interface AdPlacementConfig {
  enabled: boolean;
  label: string;
  code: string;
}

export interface SiteConfig {
  maxUploadMb: number;
  bulkLimit: number;
  requireAlpha: boolean;
  ga4MeasurementId: string;
  contactEmail: string;
  adPlacements: Record<AdPlacementKey, AdPlacementConfig>;
}

export interface DownloadEvent {
  id: string;
  imageId: string;
  categoryId: string;
  clientFingerprint: string;
  downloadedAt: Date;
}

export interface AdminActivityLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: Date;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: Date;
}

export interface UploadQueueItem {
  localId: string;
  file: File;
  previewUrl: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  tagsInput: string;
  altText: string;
  seoTitle: string;
  seoDescription: string;
  status: ImageStatus;
  scheduledAtInput: string;
  isFeatured: boolean;
  detectedWidth?: number;
  detectedHeight?: number;
  progress: number;
  uploadState: 'pending' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
}
