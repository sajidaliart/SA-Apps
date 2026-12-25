import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppListing,
  AppReport,
  AppReview,
  AppScreenshot,
  AppStatus,
  AppType,
  AppVersion,
  Category,
  DownloadEvent,
  DownloadLink,
  FavoriteItem,
  LicenseType,
  Platform,
  ReportStatus,
  SiteSettings,
  UserProfile,
} from './types';
import { DEFAULT_SITE_SETTINGS } from './types';
import { generateDocId } from './utils';

function mapDoc<T>(id: string, data: Record<string, unknown>): T {
  return { id, ...data } as T;
}

// ---------- SITE SETTINGS ----------
export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch (error) {
    console.warn('Could not fetch site settings, using defaults:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      adsEnabled: Boolean(settings.adsEnabled),
      homepageBannerEnabled: Boolean(settings.homepageBannerEnabled),
      detailSidebarAdEnabled: Boolean(settings.detailSidebarAdEnabled),
      listingFeedAdEnabled: Boolean(settings.listingFeedAdEnabled),
      searchAdEnabled: Boolean(settings.searchAdEnabled),
      adsenseClientId: (settings.adsenseClientId || '').slice(0, 100),
      adSlotBanner: (settings.adSlotBanner || '').slice(0, 80),
      adSlotSidebar: (settings.adSlotSidebar || '').slice(0, 80),
      adSlotFeed: (settings.adSlotFeed || '').slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- CATEGORIES ----------
export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('name', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Category>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), where('slug', '==', slug), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapDoc<Category>(d.id, d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategory(
  id: string | null,
  input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const targetId = id || generateDocId('cat');
  const path = `categories/${targetId}`;
  try {
    if (id) {
      await updateDoc(doc(db, 'categories', id), {
        name: input.name,
        slug: input.slug,
        description: input.description,
        icon: input.icon,
        platform: input.platform,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'categories', targetId), {
        name: input.name,
        slug: input.slug,
        description: input.description,
        icon: input.icon,
        platform: input.platform,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return targetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- APPS ----------
export async function fetchPublishedApps(maxItems = 80): Promise<AppListing[]> {
  const path = 'apps';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapDoc<AppListing>(d.id, d.data()));
    return items.sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAppsAdmin(maxItems = 200): Promise<AppListing[]> {
  const path = 'apps';
  try {
    const q = query(collection(db, path), limit(maxItems));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapDoc<AppListing>(d.id, d.data()));
    return items.sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchHomeSectionApps(): Promise<{
  featured: AppListing[];
  trending: AppListing[];
  latest: AppListing[];
  android: AppListing[];
  windows: AppListing[];
  games: AppListing[];
  premium: AppListing[];
  free: AppListing[];
}> {
  const apps = await fetchPublishedApps(80);
  return {
    featured: apps.filter((a) => a.featured).slice(0, 6),
    trending: apps.filter((a) => a.trending).slice(0, 8),
    latest: apps.slice(0, 8),
    android: apps.filter((a) => a.platform === 'android' && a.appType !== 'game').slice(0, 8),
    windows: apps.filter((a) => a.platform === 'windows' && a.appType !== 'game').slice(0, 8),
    games: apps.filter((a) => a.appType === 'game').slice(0, 8),
    premium: apps.filter((a) => a.licenseType === 'paid' || a.licenseType === 'free_trial').slice(0, 8),
    free: apps.filter((a) => a.licenseType === 'free' || a.licenseType === 'open_source').slice(0, 8),
  };
}

export async function fetchAppBySlug(slug: string, allowDraft = false): Promise<AppListing | null> {
  const path = 'apps';
  try {
    const constraints = allowDraft
      ? [where('slug', '==', slug), limit(1)]
      : [where('status', '==', 'published'), where('slug', '==', slug), limit(1)];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapDoc<AppListing>(d.id, d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SearchFilters {
  q?: string;
  platform?: Platform | 'all';
  appType?: AppType | 'all';
  license?: LicenseType | 'free_or_oss' | 'premium' | 'all';
  categorySlug?: string;
  sort?: 'relevance' | 'latest' | 'name' | 'popular';
  page?: number;
  pageSize?: number;
}

export async function searchPublishedApps(filters: SearchFilters): Promise<{
  items: AppListing[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const all = await fetchPublishedApps(120);
  const queryText = (filters.q || '').trim().toLowerCase();

  let filtered = all.filter((app) => {
    if (filters.platform && filters.platform !== 'all' && app.platform !== filters.platform) {
      return false;
    }
    if (filters.appType && filters.appType !== 'all' && app.appType !== filters.appType) {
      return false;
    }
    if (filters.categorySlug && app.categorySlug !== filters.categorySlug) {
      return false;
    }
    if (filters.license && filters.license !== 'all') {
      if (filters.license === 'free_or_oss') {
        if (app.licenseType !== 'free' && app.licenseType !== 'open_source') return false;
      } else if (filters.license === 'premium') {
        if (app.licenseType !== 'paid' && app.licenseType !== 'free_trial') return false;
      } else if (app.licenseType !== filters.license) {
        return false;
      }
    }
    if (queryText) {
      const haystack = [
        app.name,
        app.developerName,
        app.shortDescription,
        app.fullDescription,
        app.categoryName,
        app.platform,
        app.appType,
        ...(app.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(queryText)) return false;
    }
    return true;
  });

  const sort = filters.sort || 'latest';
  if (sort === 'name') {
    filtered = filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === 'popular') {
    filtered = filtered.sort((a, b) => {
      if (a.trending !== b.trending) return a.trending ? -1 : 1;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.ratingCount - a.ratingCount;
    });
  } else if (sort === 'relevance' && queryText) {
    filtered = filtered.sort((a, b) => {
      const aName = a.name.toLowerCase().startsWith(queryText) ? 3 : a.name.toLowerCase().includes(queryText) ? 2 : 0;
      const bName = b.name.toLowerCase().startsWith(queryText) ? 3 : b.name.toLowerCase().includes(queryText) ? 2 : 0;
      return bName - aName;
    });
  } else {
    filtered = filtered.sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
  }

  const pageSize = filters.pageSize || 12;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, filters.page || 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function upsertAppListing(
  id: string | null,
  payload: Omit<AppListing, 'id' | 'ratingSum' | 'ratingCount' | 'createdAt' | 'updatedAt'>,
  existingRating?: { ratingSum: number; ratingCount: number }
): Promise<string> {
  const targetId = id || generateDocId(payload.slug || 'app');
  const path = `apps/${targetId}`;
  const cleanTags = (payload.tags || []).map((t) => t.trim()).filter(Boolean).slice(0, 10);
  const cleanFeatures = (payload.features || []).map((f) => f.trim()).filter(Boolean).slice(0, 12);

  const data: Record<string, unknown> = {
    name: payload.name,
    slug: payload.slug,
    shortDescription: payload.shortDescription,
    fullDescription: payload.fullDescription,
    iconUrl: payload.iconUrl || '',
    developerName: payload.developerName,
    developerWebsite: payload.developerWebsite || '',
    platform: payload.platform,
    appType: payload.appType,
    licenseType: payload.licenseType,
    priceLabel: payload.priceLabel || '',
    categoryId: payload.categoryId,
    categoryName: payload.categoryName,
    categorySlug: payload.categorySlug,
    tags: cleanTags,
    features: cleanFeatures,
    whatsNew: payload.whatsNew || '',
    latestVersion: payload.latestVersion || '',
    fileSize: payload.fileSize || '',
    requirements: payload.requirements || '',
    releaseDate: payload.releaseDate || '',
    featured: Boolean(payload.featured),
    trending: Boolean(payload.trending),
    verified: Boolean(payload.verified),
    status: payload.status,
    verifiedDownloads: payload.verifiedDownloads || '',
    ratingSum: existingRating?.ratingSum ?? 0,
    ratingCount: existingRating?.ratingCount ?? 0,
    seoTitle: payload.seoTitle || '',
    seoDescription: payload.seoDescription || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, 'apps', id), data);
    } else {
      await setDoc(doc(db, 'apps', targetId), {
        ...data,
        createdAt: serverTimestamp(),
      });
    }
    return targetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateAppStatus(id: string, status: AppStatus): Promise<void> {
  const path = `apps/${id}`;
  try {
    await updateDoc(doc(db, 'apps', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppFlag(id: string, field: 'featured' | 'trending' | 'verified', value: boolean): Promise<void> {
  const path = `apps/${id}`;
  try {
    await updateDoc(doc(db, 'apps', id), { [field]: value, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppListing(id: string): Promise<void> {
  const path = `apps/${id}`;
  try {
    await deleteDoc(doc(db, 'apps', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- VERSIONS ----------
export async function fetchAppVersions(appId: string): Promise<AppVersion[]> {
  const path = `apps/${appId}/versions`;
  try {
    const q = query(collection(db, path), limit(40));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => mapDoc<AppVersion>(d.id, d.data()));
    return rows.sort((a, b) => (a.isLatest === b.isLatest ? b.releaseDate.localeCompare(a.releaseDate) : a.isLatest ? -1 : 1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertAppVersion(
  appId: string,
  versionId: string | null,
  input: Omit<AppVersion, 'id' | 'appId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const targetId = versionId || generateDocId('ver');
  const path = `apps/${appId}/versions/${targetId}`;
  try {
    const payload = {
      appId,
      versionName: input.versionName,
      releaseDate: input.releaseDate,
      fileSize: input.fileSize || '',
      requirements: input.requirements || '',
      changelog: input.changelog || '',
      isLatest: Boolean(input.isLatest),
      updatedAt: serverTimestamp(),
    };
    if (versionId) {
      await updateDoc(doc(db, 'apps', appId, 'versions', versionId), {
        versionName: payload.versionName,
        releaseDate: payload.releaseDate,
        fileSize: payload.fileSize,
        requirements: payload.requirements,
        changelog: payload.changelog,
        isLatest: payload.isLatest,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'apps', appId, 'versions', targetId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    if (input.isLatest) {
      await updateDoc(doc(db, 'apps', appId), {
        latestVersion: input.versionName,
        fileSize: input.fileSize || '',
        requirements: input.requirements || '',
        releaseDate: input.releaseDate,
        whatsNew: input.changelog || '',
        updatedAt: serverTimestamp(),
      });
    }
    return targetId;
  } catch (error) {
    handleFirestoreError(error, versionId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAppVersion(appId: string, versionId: string): Promise<void> {
  const path = `apps/${appId}/versions/${versionId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId, 'versions', versionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- DOWNLOAD LINKS ----------
export async function fetchDownloadLinks(appId: string): Promise<DownloadLink[]> {
  const path = `apps/${appId}/download_links`;
  try {
    const q = query(collection(db, path), limit(40));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => mapDoc<DownloadLink>(d.id, d.data()));
    return rows.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      if (a.isOfficial !== b.isOfficial) return a.isOfficial ? -1 : 1;
      return a.sourceName.localeCompare(b.sourceName);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertDownloadLink(
  appId: string,
  linkId: string | null,
  input: Omit<DownloadLink, 'id' | 'appId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const targetId = linkId || generateDocId('lnk');
  const path = `apps/${appId}/download_links/${targetId}`;
  try {
    const fields = {
      versionId: input.versionId || '',
      versionName: input.versionName || '',
      platform: input.platform,
      sourceName: input.sourceName,
      sourceUrl: input.sourceUrl.trim(),
      mirrorType: input.mirrorType,
      isActive: Boolean(input.isActive),
      isOfficial: Boolean(input.isOfficial),
      isDefault: Boolean(input.isDefault),
      updatedAt: serverTimestamp(),
    };
    if (linkId) {
      await updateDoc(doc(db, 'apps', appId, 'download_links', linkId), fields);
    } else {
      await setDoc(doc(db, 'apps', appId, 'download_links', targetId), {
        appId,
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
    return targetId;
  } catch (error) {
    handleFirestoreError(error, linkId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDownloadLink(appId: string, linkId: string): Promise<void> {
  const path = `apps/${appId}/download_links/${linkId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId, 'download_links', linkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- SCREENSHOTS ----------
export async function fetchAppScreenshots(appId: string): Promise<AppScreenshot[]> {
  const path = `apps/${appId}/screenshots`;
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(24));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<AppScreenshot>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertAppScreenshot(
  appId: string,
  shotId: string | null,
  input: Omit<AppScreenshot, 'id' | 'appId' | 'createdAt'>
): Promise<string> {
  const targetId = shotId || generateDocId('shot');
  const path = `apps/${appId}/screenshots/${targetId}`;
  try {
    if (shotId) {
      await updateDoc(doc(db, 'apps', appId, 'screenshots', shotId), {
        imageUrl: input.imageUrl.trim(),
        altText: input.altText.trim(),
        displayOrder: Number(input.displayOrder),
      });
    } else {
      await setDoc(doc(db, 'apps', appId, 'screenshots', targetId), {
        appId,
        imageUrl: input.imageUrl.trim(),
        altText: input.altText.trim(),
        displayOrder: Number(input.displayOrder),
        createdAt: serverTimestamp(),
      });
    }
    return targetId;
  } catch (error) {
    handleFirestoreError(error, shotId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAppScreenshot(appId: string, shotId: string): Promise<void> {
  const path = `apps/${appId}/screenshots/${shotId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId, 'screenshots', shotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- REVIEWS ----------
export async function fetchAppReviews(appId: string): Promise<AppReview[]> {
  const path = `apps/${appId}/reviews`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<AppReview>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAppReview(
  appId: string,
  authorName: string,
  rating: number,
  comment: string
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to leave a review.');
  const reviewId = `${user.uid}_${Date.now().toString(36)}`;
  const path = `apps/${appId}/reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'apps', appId, 'reviews', reviewId), {
      appId,
      userId: user.uid,
      authorName: authorName.slice(0, 80) || 'AppVault Member',
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAppReview(appId: string, reviewId: string): Promise<void> {
  const path = `apps/${appId}/reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- FAVORITES ----------
export async function fetchUserFavorites(uid: string): Promise<FavoriteItem[]> {
  const path = 'favorites';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<FavoriteItem>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavorite(app: AppListing, isCurrentlyFav: boolean): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to save favorites.');
  const favId = `${user.uid}_${app.id}`;
  const favRef = doc(db, 'favorites', favId);
  const path = `favorites/${favId}`;
  try {
    const existingSnap = await getDoc(favRef);
    if (isCurrentlyFav) {
      if (existingSnap.exists()) {
        await deleteDoc(favRef);
      }
      return false;
    }
    if (existingSnap.exists()) {
      return true;
    }
    await setDoc(favRef, {
      userId: user.uid,
      appId: app.id,
      appName: app.name.slice(0, 120),
      appSlug: app.slug.slice(0, 120),
      appType: app.appType,
      platform: app.platform,
      iconUrl: app.iconUrl || '',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, isCurrentlyFav ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export async function checkIsFavorite(uid: string, appId: string): Promise<boolean> {
  const favId = `${uid}_${appId}`;
  const path = `favorites/${favId}`;
  try {
    const snap = await getDoc(doc(db, 'favorites', favId));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------- DOWNLOAD EVENTS ----------
export async function recordDownloadEvent(params: {
  appId: string;
  appName: string;
  versionId?: string;
  sourceId: string;
  sourceName: string;
  platform: DownloadLink['platform'];
}): Promise<void> {
  const eventId = generateDocId('dl');
  const path = `download_events/${eventId}`;
  try {
    await setDoc(doc(db, 'download_events', eventId), {
      appId: params.appId,
      appName: params.appName.slice(0, 120),
      versionId: (params.versionId || '').slice(0, 128),
      sourceId: params.sourceId.slice(0, 128),
      sourceName: params.sourceName.slice(0, 120),
      platform: params.platform,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Download event logging skipped:', error);
  }
}

export async function fetchDownloadEventsAdmin(maxItems = 200): Promise<DownloadEvent[]> {
  const path = 'download_events';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<DownloadEvent>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------- REPORTS ----------
export async function submitReport(input: {
  appId?: string;
  appName?: string;
  reportType: AppReport['reportType'];
  message: string;
  email?: string;
}): Promise<string> {
  // Server-side IP rate limit guard
  try {
    const rateRes = await fetch('/api/report-rate-check', { method: 'POST' });
    if (rateRes.status === 429) {
      const data = (await rateRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || 'Too many reports submitted recently. Please wait before trying again.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Too many reports')) {
      throw err;
    }
  }

  const reportId = generateDocId('rpt');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      appId: (input.appId || '').slice(0, 128),
      appName: (input.appName || '').slice(0, 120),
      reportType: input.reportType,
      message: input.message.trim().slice(0, 2000),
      email: (input.email || '').trim().slice(0, 200),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchReportsAdmin(maxItems = 100): Promise<AppReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<AppReport>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportStatus(reportId: string, status: ReportStatus): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReportAdmin(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- USERS & ADMIN OVERVIEW ----------
export async function fetchUsersAdmin(maxItems = 100): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<UserProfile>(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserAdminRole(targetUser: UserProfile, makeAdmin: boolean): Promise<void> {
  const current = auth.currentUser;
  if (!current) throw new Error('Unauthorized');
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUser.uid), {
    role: makeAdmin ? 'admin' : 'user',
    updatedAt: serverTimestamp(),
  });
  if (makeAdmin) {
    batch.set(doc(db, 'admins', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      grantedBy: current.uid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', targetUser.uid));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${targetUser.uid}`);
  }
}

export async function fetchAdminOverviewStats(): Promise<{
  publishedApps: number;
  draftApps: number;
  totalCategories: number;
  totalDownloadClicks: number;
  openReports: number;
  totalUsers: number;
}> {
  const [pubSnap, draftSnap, catSnap, dlSnap, rptSnap, usrSnap] = await Promise.all([
    getCountFromServer(query(collection(db, 'apps'), where('status', '==', 'published'))),
    getCountFromServer(query(collection(db, 'apps'), where('status', '==', 'draft'))),
    getCountFromServer(collection(db, 'categories')),
    getCountFromServer(collection(db, 'download_events')),
    getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'open'))),
    getCountFromServer(collection(db, 'users')),
  ]);

  return {
    publishedApps: pubSnap.data().count,
    draftApps: draftSnap.data().count,
    totalCategories: catSnap.data().count,
    totalDownloadClicks: dlSnap.data().count,
    openReports: rptSnap.data().count,
    totalUsers: usrSnap.data().count,
  };
}

function getTimeMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? 0 : t;
  }
  return 0;
}
