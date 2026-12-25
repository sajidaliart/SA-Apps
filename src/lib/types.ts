export type Platform = 'android' | 'windows' | 'macos' | 'linux';
export type LinkPlatform = Platform | 'web';
export type CategoryPlatform = Platform | 'games' | 'all';
export type AppType = 'app' | 'software' | 'game';
export type LicenseType = 'free' | 'open_source' | 'freemium' | 'paid' | 'free_trial';
export type AppStatus = 'draft' | 'published' | 'archived';
export type MirrorType = 'official' | 'store' | 'mirror';
export type ReportType = 'broken_link' | 'copyright' | 'malware' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'archived';
export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  platform: CategoryPlatform;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppListing {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  iconUrl: string;
  developerName: string;
  developerWebsite?: string;
  platform: Platform;
  appType: AppType;
  licenseType: LicenseType;
  priceLabel?: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  tags: string[];
  features: string[];
  whatsNew?: string;
  latestVersion?: string;
  fileSize?: string;
  requirements?: string;
  releaseDate?: string;
  featured: boolean;
  trending: boolean;
  verified: boolean;
  status: AppStatus;
  verifiedDownloads?: string;
  ratingSum: number;
  ratingCount: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppVersion {
  id: string;
  appId: string;
  versionName: string;
  releaseDate: string;
  fileSize?: string;
  requirements?: string;
  changelog?: string;
  isLatest: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DownloadLink {
  id: string;
  appId: string;
  versionId?: string;
  versionName?: string;
  platform: LinkPlatform;
  sourceName: string;
  sourceUrl: string;
  mirrorType: MirrorType;
  isActive: boolean;
  isOfficial: boolean;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppScreenshot {
  id: string;
  appId: string;
  imageUrl: string;
  altText: string;
  displayOrder: number;
  createdAt?: unknown;
}

export interface AppReview {
  id: string;
  appId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FavoriteItem {
  id: string;
  userId: string;
  appId: string;
  appName: string;
  appSlug: string;
  appType: AppType;
  platform: Platform;
  iconUrl?: string;
  createdAt?: unknown;
}

export interface DownloadEvent {
  id: string;
  appId: string;
  appName: string;
  versionId?: string;
  sourceId: string;
  sourceName: string;
  platform: LinkPlatform;
  createdAt?: unknown;
}

export interface AppReport {
  id: string;
  appId?: string;
  appName?: string;
  reportType: ReportType;
  message: string;
  email?: string;
  status: ReportStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  adsEnabled: boolean;
  homepageBannerEnabled: boolean;
  detailSidebarAdEnabled: boolean;
  listingFeedAdEnabled: boolean;
  searchAdEnabled: boolean;
  adsenseClientId?: string;
  adSlotBanner?: string;
  adSlotSidebar?: string;
  adSlotFeed?: string;
  updatedAt?: unknown;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  adsEnabled: false,
  homepageBannerEnabled: true,
  detailSidebarAdEnabled: true,
  listingFeedAdEnabled: true,
  searchAdEnabled: true,
  adsenseClientId: '',
  adSlotBanner: '',
  adSlotSidebar: '',
  adSlotFeed: '',
};
