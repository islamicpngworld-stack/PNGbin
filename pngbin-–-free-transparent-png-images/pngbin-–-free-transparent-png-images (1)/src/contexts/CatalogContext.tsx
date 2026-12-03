import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase.ts';
import {
  getClientFingerprint,
  isImageVisibleToPublic,
  slugify,
} from '../lib/utils.ts';
import {
  AdPlacementKey,
  AdminActivityLog,
  AdminUser,
  Category,
  ContactMessage,
  DownloadEvent,
  PngImage,
  SiteConfig,
  VectorFile,
  VectorFormat,
} from '../types.ts';
import { logAdminAction, useAuth } from './AuthContext.tsx';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  maxUploadMb: 25,
  bulkLimit: 50,
  requireAlpha: false,
  ga4MeasurementId: '',
  contactEmail: 'contact@pngbin.com',
  adPlacements: {
    header: { enabled: false, label: 'Header Banner (728x90)', code: '' },
    homepage: { enabled: false, label: 'Homepage Leaderboard', code: '' },
    sidebar: { enabled: false, label: 'Catalog Sidebar (300x250)', code: '' },
    in_grid: { enabled: false, label: 'Between Image Grid Slot', code: '' },
    detail: { enabled: false, label: 'Image Detail Page Ad', code: '' },
    download: { enabled: false, label: 'Download Action Ad', code: '' },
  },
};

interface CatalogContextValue {
  categories: Category[];
  images: PngImage[];
  publicImages: PngImage[];
  vectors: VectorFile[];
  publicVectors: VectorFile[];
  siteConfig: SiteConfig;
  downloads: DownloadEvent[];
  activityLogs: AdminActivityLog[];
  contactMessages: ContactMessage[];
  adminsList: AdminUser[];
  loading: boolean;
  seeding: boolean;
  error: string | null;
  recordDownloadAndTrigger: (image: PngImage) => Promise<void>;
  recordVectorDownloadAndTrigger: (vector: VectorFile) => Promise<void>;
  createImageRecord: (payload: Omit<PngImage, 'id' | 'downloads' | 'uploadedBy' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateImageRecord: (id: string, updates: Partial<PngImage>) => Promise<void>;
  deleteImageRecord: (image: PngImage) => Promise<void>;
  bulkDeleteImages: (imagesToDelete: PngImage[]) => Promise<void>;
  createVectorRecord: (payload: Omit<VectorFile, 'id' | 'downloads' | 'uploadedBy' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateVectorRecord: (id: string, updates: Partial<VectorFile>) => Promise<void>;
  deleteVectorRecord: (vector: VectorFile) => Promise<void>;
  createCategory: (payload: Omit<Category, 'id' | 'createdAt'>) => Promise<string>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (category: Category) => Promise<void>;
  reorderCategories: (orderedIds: string[]) => Promise<void>;
  saveSiteConfig: (config: SiteConfig) => Promise<void>;
  saveAdminMember: (member: { uid: string; name: string; email: string; role: 'super_admin' | 'editor'; isActive: boolean }) => Promise<void>;
  deleteAdminMember: (uid: string) => Promise<void>;
  submitContactMessage: (payload: { name: string; email: string; subject: string; message: string }) => Promise<void>;
  syncStarterCatalogToFirestore: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

function parseTimestamp(val: unknown): Date {
  if (val instanceof Timestamp) return val.toDate();
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (typeof val === 'string' || typeof val === 'number') {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, isSuperAdmin, loading: authLoading, user, getIdToken } = useAuth();

  const [firestoreCategories, setFirestoreCategories] = useState<Category[] | null>(null);
  const [firestoreImages, setFirestoreImages] = useState<PngImage[] | null>(null);
  const [firestoreVectors, setFirestoreVectors] = useState<VectorFile[] | null>(null);
  const [starterCategories, setStarterCategories] = useState<Category[]>([]);
  const [starterImages, setStarterImages] = useState<PngImage[]>([]);
  const [starterVectors, setStarterVectors] = useState<VectorFile[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [downloads, setDownloads] = useState<DownloadEvent[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [adminsList, setAdminsList] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const downloadCooldownRef = useRef<Map<string, number>>(new Map());
  const autoSeededRef = useRef(false);

  // Fetch starter catalog assets from server so visitors see categories, transparent PNGs & starter vectors immediately
  useEffect(() => {
    let active = true;
    fetch('/api/starter-catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const cats: Category[] = (data.categories || []).map((c: Category) => ({
          ...c,
          createdAt: new Date(),
        }));
        const imgs: PngImage[] = (data.images || []).map((img: PngImage) => ({
          ...img,
          status: 'published',
          scheduledAt: null,
          uploadedBy: 'system',
          createdAt: new Date(Date.now() - Math.floor(Math.random() * 14) * 86400_000),
          updatedAt: new Date(),
          isStarterSeed: true,
        }));
        const vecs: VectorFile[] = (data.vectors || []).map((vec: VectorFile, idx: number) => ({
          ...vec,
          status: 'published',
          uploadedBy: 'system',
          createdAt: new Date(Date.now() - (idx + 1) * 86400_000),
          updatedAt: new Date(),
          isStarterSeed: true,
        }));
        setStarterCategories(cats);
        setStarterImages(imgs);
        setStarterVectors(vecs);
      })
      .catch((err) => console.error('Starter catalog fetch failed:', err));

    return () => {
      active = false;
    };
  }, []);

  // Subscribe to categories
  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Category[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            slug: String(data.slug || d.id),
            description: String(data.description || ''),
            thumbnail: String(data.thumbnail || ''),
            seoTitle: String(data.seoTitle || ''),
            seoDescription: String(data.seoDescription || ''),
            sortOrder: Number(data.sortOrder ?? 0),
            createdAt: parseTimestamp(data.createdAt),
          };
        });
        setFirestoreCategories(list);
        setLoading(false);
      },
      (err) => {
        console.error('Categories subscription error:', err);
        setFirestoreCategories([]);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Subscribe to images (public filter when not admin; full catalog when super admin)
  useEffect(() => {
    if (authLoading) return;
    const imagesQuery = isSuperAdmin
      ? query(collection(db, 'images'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'images'), where('status', '==', 'published'));

    const unsub = onSnapshot(
      imagesQuery,
      (snap) => {
        const list: PngImage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            slug: String(data.slug || d.id),
            description: String(data.description || ''),
            imagePath: String(data.imagePath || ''),
            thumbnailPath: String(data.thumbnailPath || ''),
            categoryId: String(data.categoryId || ''),
            categorySlug: String(data.categorySlug || ''),
            categoryName: String(data.categoryName || ''),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            width: Number(data.width || 0),
            height: Number(data.height || 0),
            fileSize: Number(data.fileSize || 0),
            fileType: String(data.fileType || 'image/png'),
            altText: String(data.altText || data.title || ''),
            seoTitle: String(data.seoTitle || ''),
            seoDescription: String(data.seoDescription || ''),
            status: (data.status || 'published') as PngImage['status'],
            scheduledAt: data.scheduledAt ? parseTimestamp(data.scheduledAt) : null,
            isFeatured: Boolean(data.isFeatured),
            downloads: Number(data.downloads || 0),
            uploadedBy: String(data.uploadedBy || ''),
            createdAt: parseTimestamp(data.createdAt),
            updatedAt: parseTimestamp(data.updatedAt),
          };
        });
        list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        setFirestoreImages(list);
      },
      (err) => {
        console.error('Images subscription error:', err);
        setFirestoreImages([]);
      }
    );

    return () => unsub();
  }, [authLoading, isSuperAdmin]);

  // Subscribe to CDR / Vector files
  useEffect(() => {
    if (authLoading) return;
    const vectorsQuery = isSuperAdmin
      ? query(collection(db, 'vectors'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'vectors'), where('status', '==', 'published'));

    const unsub = onSnapshot(
      vectorsQuery,
      (snap) => {
        const list: VectorFile[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            slug: String(data.slug || d.id),
            description: String(data.description || ''),
            format: (data.format || 'CDR') as VectorFormat,
            filePath: String(data.filePath || ''),
            previewPath: String(data.previewPath || ''),
            originalFilename: String(data.originalFilename || ''),
            categoryId: String(data.categoryId || ''),
            categorySlug: String(data.categorySlug || ''),
            categoryName: String(data.categoryName || ''),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            fileSize: Number(data.fileSize || 0),
            softwareNote: String(data.softwareNote || ''),
            seoTitle: String(data.seoTitle || ''),
            seoDescription: String(data.seoDescription || ''),
            status: (data.status || 'published') as VectorFile['status'],
            downloads: Number(data.downloads || 0),
            uploadedBy: String(data.uploadedBy || ''),
            createdAt: parseTimestamp(data.createdAt),
            updatedAt: parseTimestamp(data.updatedAt),
          };
        });
        list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        setFirestoreVectors(list);
      },
      (err) => {
        console.error('Vectors subscription error:', err);
        setFirestoreVectors([]);
      }
    );

    return () => unsub();
  }, [authLoading, isSuperAdmin]);

  // Subscribe to public siteSettings
  useEffect(() => {
    if (authLoading) return;
    const q = isSuperAdmin
      ? collection(db, 'siteSettings')
      : query(collection(db, 'siteSettings'), where('isPublic', '==', true));

    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) return;
        const next: SiteConfig = {
          ...DEFAULT_SITE_CONFIG,
          adPlacements: { ...DEFAULT_SITE_CONFIG.adPlacements },
        };
        for (const docSnap of snap.docs) {
          const { settingKey, settingValue } = docSnap.data();
          if (settingKey === 'site_config_json' && typeof settingValue === 'string') {
            try {
              const parsed = JSON.parse(settingValue);
              if (typeof parsed.maxUploadMb === 'number') next.maxUploadMb = parsed.maxUploadMb;
              if (typeof parsed.bulkLimit === 'number') next.bulkLimit = parsed.bulkLimit;
              if (typeof parsed.requireAlpha === 'boolean') next.requireAlpha = parsed.requireAlpha;
              if (typeof parsed.ga4MeasurementId === 'string') next.ga4MeasurementId = parsed.ga4MeasurementId;
              if (typeof parsed.contactEmail === 'string') next.contactEmail = parsed.contactEmail;
              if (parsed.adPlacements && typeof parsed.adPlacements === 'object') {
                for (const key of Object.keys(next.adPlacements) as AdPlacementKey[]) {
                  if (parsed.adPlacements[key]) {
                    next.adPlacements[key] = {
                      ...next.adPlacements[key],
                      ...parsed.adPlacements[key],
                    };
                  }
                }
              }
            } catch {
              // ignore malformed settings JSON
            }
          }
        }
        setSiteConfig(next);
      },
      (err) => {
        console.error('SiteSettings error:', err);
      }
    );
    return () => unsub();
  }, [authLoading, isSuperAdmin]);

  // Subscribe to Admin-only analytics, activity logs, messages, and admin team
  useEffect(() => {
    if (!isSuperAdmin) {
      setDownloads([]);
      setActivityLogs([]);
      setContactMessages([]);
      setAdminsList([]);
      return;
    }

    const unsubDownloads = onSnapshot(
      collection(db, 'downloads'),
      (snap) => {
        setDownloads(
          snap.docs.map((d) => ({
            id: d.id,
            imageId: String(d.data().imageId || ''),
            categoryId: String(d.data().categoryId || ''),
            clientFingerprint: String(d.data().clientFingerprint || ''),
            downloadedAt: parseTimestamp(d.data().downloadedAt),
          }))
        );
      },
      (err) => console.error('Downloads analytics error:', err)
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'adminActivityLogs'), orderBy('createdAt', 'desc')),
      (snap) => {
        setActivityLogs(
          snap.docs.slice(0, 100).map((d) => ({
            id: d.id,
            adminUid: String(d.data().adminUid || ''),
            adminEmail: String(d.data().adminEmail || ''),
            action: String(d.data().action || ''),
            targetType: String(d.data().targetType || ''),
            targetId: d.data().targetId ? String(d.data().targetId) : undefined,
            details: d.data().details ? String(d.data().details) : undefined,
            createdAt: parseTimestamp(d.data().createdAt),
          }))
        );
      },
      (err) => console.error('Activity logs error:', err)
    );

    const unsubMessages = onSnapshot(
      query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc')),
      (snap) => {
        setContactMessages(
          snap.docs.map((d) => ({
            id: d.id,
            name: String(d.data().name || ''),
            email: String(d.data().email || ''),
            subject: String(d.data().subject || ''),
            message: String(d.data().message || ''),
            createdAt: parseTimestamp(d.data().createdAt),
          }))
        );
      },
      (err) => console.error('Contact messages error:', err)
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        setAdminsList(
          snap.docs.map((d) => ({
            id: d.id,
            uid: String(d.data().uid || d.id),
            name: String(d.data().name || ''),
            email: String(d.data().email || ''),
            role: d.data().role === 'super_admin' ? 'super_admin' : 'editor',
            isActive: Boolean(d.data().isActive),
            createdAt: parseTimestamp(d.data().createdAt),
          }))
        );
      },
      (err) => console.error('Admins list error:', err)
    );

    return () => {
      unsubDownloads();
      unsubLogs();
      unsubMessages();
      unsubAdmins();
    };
  }, [isSuperAdmin]);

  const syncStarterCatalogToFirestore = useCallback(async () => {
    if (!auth.currentUser || !isAdmin || starterCategories.length === 0) return;
    setSeeding(true);
    try {
      // Batch 1: Create all 20 categories first so image rules `exists(/categories/...)` pass
      const catBatch = writeBatch(db);
      for (const cat of starterCategories) {
        catBatch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          thumbnail: cat.thumbnail,
          seoTitle: cat.seoTitle,
          seoDescription: cat.seoDescription,
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
        });
      }
      await catBatch.commit();

      // Batch 2: Create all 20 starter transparent PNGs
      const imgBatch = writeBatch(db);
      for (const img of starterImages) {
        imgBatch.set(doc(db, 'images', img.id), {
          title: img.title,
          slug: img.slug,
          description: img.description,
          imagePath: img.imagePath,
          thumbnailPath: img.thumbnailPath,
          categoryId: img.categoryId,
          categorySlug: img.categorySlug,
          categoryName: img.categoryName,
          tags: img.tags,
          width: img.width,
          height: img.height,
          fileSize: img.fileSize,
          fileType: img.fileType,
          altText: img.altText,
          seoTitle: img.seoTitle,
          seoDescription: img.seoDescription,
          status: 'published',
          scheduledAt: null,
          isFeatured: img.isFeatured,
          downloads: img.downloads,
          uploadedBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await imgBatch.commit();

      if (starterVectors.length > 0) {
        const vecBatch = writeBatch(db);
        for (const vec of starterVectors) {
          vecBatch.set(doc(db, 'vectors', vec.id), {
            title: vec.title,
            slug: vec.slug,
            description: vec.description,
            format: vec.format,
            filePath: vec.filePath,
            previewPath: vec.previewPath,
            originalFilename: vec.originalFilename,
            categoryId: vec.categoryId,
            categorySlug: vec.categorySlug,
            categoryName: vec.categoryName,
            tags: vec.tags,
            fileSize: vec.fileSize,
            softwareNote: vec.softwareNote,
            seoTitle: vec.seoTitle,
            seoDescription: vec.seoDescription,
            status: 'published',
            downloads: vec.downloads,
            uploadedBy: auth.currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await vecBatch.commit();
      }

      if (isSuperAdmin) {
        await setDoc(doc(db, 'siteSettings', 'site_config_json'), {
          settingKey: 'site_config_json',
          settingValue: JSON.stringify(DEFAULT_SITE_CONFIG),
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
      }

      await logAdminAction('SEED_CATALOG', 'system', 'starter', 'Initialized starter categories, PNGs, and vectors');
    } catch (err) {
      console.error('Failed to sync starter catalog:', err);
      setError('Could not initialize starter catalog in Firestore.');
    } finally {
      setSeeding(false);
    }
  }, [isAdmin, isSuperAdmin, starterCategories, starterImages, starterVectors]);

  // Auto-seed Firestore once when Super Admin logs in and Firestore categories is still empty
  useEffect(() => {
    if (
      !autoSeededRef.current &&
      isSuperAdmin &&
      firestoreCategories !== null &&
      firestoreCategories.length === 0 &&
      starterCategories.length > 0 &&
      !seeding
    ) {
      autoSeededRef.current = true;
      void syncStarterCatalogToFirestore();
    }
  }, [firestoreCategories, isSuperAdmin, seeding, starterCategories.length, syncStarterCatalogToFirestore]);

  // Dynamic Google Analytics 4 injection when configured by Super Admin
  useEffect(() => {
    const gaId = siteConfig.ga4MeasurementId?.trim();
    if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;
    if (document.getElementById('pngbin-ga4-script')) return;

    const script = document.createElement('script');
    script.id = 'pngbin-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    const inline = document.createElement('script');
    inline.id = 'pngbin-ga4-init';
    inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`;
    document.head.appendChild(inline);
  }, [siteConfig.ga4MeasurementId]);

  const categories = useMemo(() => {
    if (firestoreCategories && firestoreCategories.length > 0) {
      return firestoreCategories;
    }
    return starterCategories;
  }, [firestoreCategories, starterCategories]);

  const images = useMemo(() => {
    if (firestoreImages && firestoreImages.length > 0) {
      return firestoreImages;
    }
    return starterImages;
  }, [firestoreImages, starterImages]);

  const publicImages = useMemo(
    () => images.filter((img) => isImageVisibleToPublic(img)),
    [images]
  );

  const vectors = useMemo(() => {
    if (firestoreVectors && firestoreVectors.length > 0) {
      return firestoreVectors;
    }
    return starterVectors;
  }, [firestoreVectors, starterVectors]);

  const publicVectors = useMemo(
    () => vectors.filter((vec) => vec.status === 'published'),
    [vectors]
  );

  const recordDownloadAndTrigger = async (image: PngImage) => {
    const filename = image.imagePath.split('/').pop() || `${image.slug}.png`;
    const downloadUrl = `/api/download/${encodeURIComponent(filename)}?name=${encodeURIComponent(image.slug)}`;

    // Trigger lossless original PNG download immediately
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${image.slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Anti-double-count cooldown (15 seconds per image)
    const now = Date.now();
    const lastTs = downloadCooldownRef.current.get(image.id) || 0;
    if (now - lastTs < 15_000) {
      return;
    }
    downloadCooldownRef.current.set(image.id, now);

    // Update local starter image download counter smoothly if not yet seeded in Firestore
    if (image.isStarterSeed && (!firestoreImages || firestoreImages.length === 0)) {
      setStarterImages((prev) =>
        prev.map((item) =>
          item.id === image.id ? { ...item, downloads: item.downloads + 1 } : item
        )
      );
      return;
    }

    try {
      const dlId = `dl_${now}_${Math.random().toString(36).slice(2, 8)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'downloads', dlId), {
        imageId: image.id,
        categoryId: image.categoryId,
        clientFingerprint: getClientFingerprint(),
        downloadedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'images', image.id), {
        downloads: image.downloads + 1,
      });
      await batch.commit();
    } catch (err) {
      console.error('Download counter update skipped:', err);
    }
  };

  const recordVectorDownloadAndTrigger = async (vector: VectorFile) => {
    const filename = vector.filePath.split('/').pop() || `${vector.slug}.${vector.format.toLowerCase()}`;
    const ext = vector.format.toLowerCase();
    const downloadUrl = `/api/download-vector/${encodeURIComponent(filename)}?name=${encodeURIComponent(vector.slug)}`;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${vector.slug}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    const now = Date.now();
    const lastTs = downloadCooldownRef.current.get(`vec_${vector.id}`) || 0;
    if (now - lastTs < 15_000) {
      return;
    }
    downloadCooldownRef.current.set(`vec_${vector.id}`, now);

    if (vector.isStarterSeed && (!firestoreVectors || firestoreVectors.length === 0)) {
      setStarterVectors((prev) =>
        prev.map((item) =>
          item.id === vector.id ? { ...item, downloads: item.downloads + 1 } : item
        )
      );
      return;
    }

    try {
      const dlId = `dl_${now}_${Math.random().toString(36).slice(2, 8)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'downloads', dlId), {
        imageId: vector.id,
        categoryId: vector.categoryId,
        clientFingerprint: getClientFingerprint(),
        downloadedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'vectors', vector.id), {
        downloads: vector.downloads + 1,
      });
      await batch.commit();
    } catch (err) {
      console.error('Vector download counter update skipped:', err);
    }
  };

  const syncSitemapEntry = async (
    action: 'upsert' | 'remove',
    entry: { slug: string; categorySlug: string; title?: string; description?: string; imagePath?: string },
    type?: 'image' | 'vector'
  ) => {
    try {
      const token = await getIdToken();
      if (!token) return;
      await fetch('/api/seo-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, entry, categorySlug: entry.categorySlug, type }),
      });
    } catch {
      // non-fatal sitemap cache sync
    }
  };

  const createImageRecord = async (
    payload: Omit<PngImage, 'id' | 'downloads' | 'uploadedBy' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) throw new Error('Not signed in');
    // Ensure categories exist in Firestore before creating image
    if (firestoreCategories !== null && firestoreCategories.length === 0) {
      await syncStarterCatalogToFirestore();
    }
    const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `images/${id}`;
    try {
      await setDoc(doc(db, 'images', id), {
        ...payload,
        slug: slugify(payload.slug || payload.title),
        scheduledAt: payload.scheduledAt ? Timestamp.fromDate(payload.scheduledAt) : null,
        downloads: 0,
        uploadedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (payload.status === 'published') {
        void syncSitemapEntry('upsert', {
          slug: payload.slug,
          categorySlug: payload.categorySlug,
          title: payload.title,
          description: payload.description,
          imagePath: payload.imagePath,
        });
      }
      await logAdminAction('UPLOAD_IMAGE', 'image', id, payload.title);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateImageRecord = async (id: string, updates: Partial<PngImage>) => {
    const path = `images/${id}`;
    try {
      const existingSnap = await getDocs(query(collection(db, 'images'), where('__name__', '==', id)));
      const existingData = existingSnap.docs[0]?.data();
      const docPayload: Record<string, unknown> = {
        ...updates,
        updatedAt: serverTimestamp(),
      };
      delete docPayload.id;
      delete docPayload.createdAt;
      delete docPayload.uploadedBy;
      delete docPayload.isStarterSeed;
      if ('scheduledAt' in updates) {
        docPayload.scheduledAt = updates.scheduledAt
          ? Timestamp.fromDate(updates.scheduledAt)
          : null;
      }

      await updateDoc(doc(db, 'images', id), docPayload);
      const nextStatus = updates.status || existingData?.status;
      const nextSlug = updates.slug || existingData?.slug;
      const nextCatSlug = updates.categorySlug || existingData?.categorySlug;
      if (nextStatus === 'published' && nextSlug && nextCatSlug) {
        void syncSitemapEntry('upsert', {
          slug: nextSlug,
          categorySlug: nextCatSlug,
          title: updates.title || existingData?.title,
          description: updates.description || existingData?.description,
          imagePath: updates.imagePath || existingData?.imagePath,
        });
      }
      await logAdminAction('UPDATE_IMAGE', 'image', id, updates.title || existingData?.title);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteImageRecord = async (image: PngImage) => {
    const path = `images/${image.id}`;
    try {
      await deleteDoc(doc(db, 'images', image.id));
      const token = await getIdToken();
      if (token && !image.isStarterSeed) {
        await fetch('/api/assets', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            imagePath: image.imagePath,
            thumbnailPath: image.thumbnailPath,
          }),
        });
      }
      void syncSitemapEntry('remove', { slug: image.slug, categorySlug: image.categorySlug });
      await logAdminAction('DELETE_IMAGE', 'image', image.id, image.title);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const bulkDeleteImages = async (imagesToDelete: PngImage[]) => {
    if (imagesToDelete.length === 0) return;
    const batch = writeBatch(db);
    for (const img of imagesToDelete) {
      batch.delete(doc(db, 'images', img.id));
    }
    try {
      await batch.commit();
      const token = await getIdToken();
      if (token) {
        await Promise.all(
          imagesToDelete
            .filter((img) => !img.isStarterSeed)
            .map((img) =>
              fetch('/api/assets', {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  imagePath: img.imagePath,
                  thumbnailPath: img.thumbnailPath,
                }),
              })
            )
        );
      }
      await logAdminAction('BULK_DELETE_IMAGES', 'image', `${imagesToDelete.length}`, `Deleted ${imagesToDelete.length} PNGs`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'images/bulk');
    }
  };

  const createVectorRecord = async (
    payload: Omit<VectorFile, 'id' | 'downloads' | 'uploadedBy' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) throw new Error('Not signed in');
    if (firestoreCategories !== null && firestoreCategories.length === 0) {
      await syncStarterCatalogToFirestore();
    }
    const id = `vec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `vectors/${id}`;
    const cleanSlug = slugify(payload.slug || payload.title);
    try {
      await setDoc(doc(db, 'vectors', id), {
        ...payload,
        slug: cleanSlug,
        downloads: 0,
        uploadedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (payload.status === 'published') {
        void syncSitemapEntry(
          'upsert',
          {
            slug: cleanSlug,
            categorySlug: payload.categorySlug,
            title: payload.title,
            description: payload.description,
          },
          'vector'
        );
      }
      await logAdminAction('UPLOAD_VECTOR', 'vector', id, `${payload.format}: ${payload.title}`);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateVectorRecord = async (id: string, updates: Partial<VectorFile>) => {
    const path = `vectors/${id}`;
    try {
      const existingSnap = await getDocs(query(collection(db, 'vectors'), where('__name__', '==', id)));
      const existingData = existingSnap.docs[0]?.data();
      const docPayload: Record<string, unknown> = {
        ...updates,
        updatedAt: serverTimestamp(),
      };
      delete docPayload.id;
      delete docPayload.createdAt;
      delete docPayload.uploadedBy;
      delete docPayload.isStarterSeed;

      await updateDoc(doc(db, 'vectors', id), docPayload);
      const nextStatus = updates.status || existingData?.status;
      const nextSlug = updates.slug || existingData?.slug;
      const nextCatSlug = updates.categorySlug || existingData?.categorySlug;
      if (nextStatus === 'published' && nextSlug && nextCatSlug) {
        void syncSitemapEntry(
          'upsert',
          {
            slug: nextSlug,
            categorySlug: nextCatSlug,
            title: updates.title || existingData?.title,
          },
          'vector'
        );
      } else if (nextSlug && nextCatSlug) {
        void syncSitemapEntry('remove', { slug: nextSlug, categorySlug: nextCatSlug }, 'vector');
      }
      await logAdminAction('UPDATE_VECTOR', 'vector', id, updates.title || existingData?.title);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteVectorRecord = async (vector: VectorFile) => {
    const path = `vectors/${vector.id}`;
    try {
      await deleteDoc(doc(db, 'vectors', vector.id));
      const token = await getIdToken();
      if (token && !vector.isStarterSeed) {
        await fetch('/api/vector-assets', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            filePath: vector.filePath,
            previewPath: vector.previewPath,
          }),
        });
      }
      void syncSitemapEntry('remove', { slug: vector.slug, categorySlug: vector.categorySlug }, 'vector');
      await logAdminAction('DELETE_VECTOR', 'vector', vector.id, vector.title);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const createCategory = async (payload: Omit<Category, 'id' | 'createdAt'>) => {
    const slug = slugify(payload.slug || payload.name);
    const id = `cat-${slug}-${Math.random().toString(36).slice(2, 5)}`;
    const path = `categories/${id}`;
    try {
      await setDoc(doc(db, 'categories', id), {
        name: payload.name,
        slug,
        description: payload.description || '',
        thumbnail: payload.thumbnail || '',
        seoTitle: payload.seoTitle || `${payload.name} – Transparent PNGs | PNGbin`,
        seoDescription: payload.seoDescription || '',
        sortOrder: payload.sortOrder,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('CREATE_CATEGORY', 'category', id, payload.name);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    const path = `categories/${id}`;
    try {
      const clean: Record<string, unknown> = { ...updates };
      delete clean.id;
      delete clean.createdAt;
      await updateDoc(doc(db, 'categories', id), clean);
      await logAdminAction('UPDATE_CATEGORY', 'category', id, updates.name);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteCategory = async (category: Category) => {
    const path = `categories/${category.id}`;
    try {
      await deleteDoc(doc(db, 'categories', category.id));
      await logAdminAction('DELETE_CATEGORY', 'category', category.id, category.name);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const reorderCategories = async (orderedIds: string[]) => {
    const batch = writeBatch(db);
    orderedIds.forEach((id, idx) => {
      batch.update(doc(db, 'categories', id), { sortOrder: idx + 1 });
    });
    try {
      await batch.commit();
      await logAdminAction('REORDER_CATEGORIES', 'category', 'all', 'Updated category display order');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'categories/reorder');
    }
  };

  const saveSiteConfig = async (config: SiteConfig) => {
    const path = 'siteSettings/site_config_json';
    try {
      await setDoc(doc(db, 'siteSettings', 'site_config_json'), {
        settingKey: 'site_config_json',
        settingValue: JSON.stringify(config),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
      setSiteConfig(config);
      await logAdminAction('UPDATE_SETTINGS', 'siteSettings', 'site_config_json', 'Updated site, ad, and analytics settings');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveAdminMember = async (member: {
    uid: string;
    name: string;
    email: string;
    role: 'super_admin' | 'editor';
    isActive: boolean;
  }) => {
    const path = `admins/${member.uid}`;
    try {
      await setDoc(doc(db, 'admins', member.uid), {
        uid: member.uid,
        name: member.name,
        email: member.email,
        role: member.role,
        isActive: member.isActive,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('SAVE_ADMIN_ROLE', 'admin', member.uid, `${member.email} (${member.role})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteAdminMember = async (uid: string) => {
    const path = `admins/${uid}`;
    try {
      await deleteDoc(doc(db, 'admins', uid));
      await logAdminAction('REMOVE_ADMIN', 'admin', uid, 'Removed admin access');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const submitContactMessage = async (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => {
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `contactMessages/${id}`;
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  return (
    <CatalogContext.Provider
      value={{
        categories,
        images,
        publicImages,
        vectors,
        publicVectors,
        siteConfig,
        downloads,
        activityLogs,
        contactMessages,
        adminsList,
        loading,
        seeding,
        error,
        recordDownloadAndTrigger,
        recordVectorDownloadAndTrigger,
        createImageRecord,
        updateImageRecord,
        deleteImageRecord,
        bulkDeleteImages,
        createVectorRecord,
        updateVectorRecord,
        deleteVectorRecord,
        createCategory,
        updateCategory,
        deleteCategory,
        reorderCategories,
        saveSiteConfig,
        saveAdminMember,
        deleteAdminMember,
        submitContactMessage,
        syncStarterCatalogToFirestore,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
