import { z } from 'zod';

const slugRegex = /^[a-z0-9-]+$/;
const idRegex = /^[a-zA-Z0-9_-]+$/;
const httpsUrlRegex = /^https:\/\/[^\s]+$/;
const safeMediaRegex = /^(https:\/\/[^\s]+|\/src\/assets\/images\/[a-zA-Z0-9_.\-]+)$/;

export const safeIdSchema = z.string().min(1).max(128).regex(idRegex, 'Invalid identifier');
export const slugSchema = z.string().min(1).max(120).regex(slugRegex, 'Use lowercase letters, numbers, and hyphens');
export const httpsUrlSchema = z.string().min(10).max(1000).regex(httpsUrlRegex, 'Must be a valid HTTPS URL');
export const optionalHttpsUrlSchema = z
  .string()
  .max(1000)
  .refine((v) => v === '' || httpsUrlRegex.test(v), 'Must be a valid HTTPS URL');
export const optionalMediaUrlSchema = z
  .string()
  .max(1000)
  .refine((v) => v === '' || safeMediaRegex.test(v), 'Must be an HTTPS URL or local image asset');

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(80),
  slug: slugSchema,
  description: z.string().trim().max(400),
  icon: z.string().trim().min(1).max(60),
  platform: z.enum(['android', 'windows', 'macos', 'linux', 'games', 'all']),
});

export const appFormSchema = z.object({
  name: z.string().trim().min(1, 'App name is required').max(120),
  slug: slugSchema,
  shortDescription: z.string().trim().min(1, 'Short description is required').max(240),
  fullDescription: z.string().trim().max(12000),
  iconUrl: optionalMediaUrlSchema,
  developerName: z.string().trim().min(1, 'Developer name is required').max(120),
  developerWebsite: optionalHttpsUrlSchema,
  platform: z.enum(['android', 'windows', 'macos', 'linux']),
  appType: z.enum(['app', 'software', 'game']),
  licenseType: z.enum(['free', 'open_source', 'freemium', 'paid', 'free_trial']),
  priceLabel: z.string().trim().max(60),
  categoryId: safeIdSchema,
  tagsInput: z.string().max(400),
  featuresInput: z.string().max(1600),
  whatsNew: z.string().trim().max(3000),
  latestVersion: z.string().trim().max(60),
  fileSize: z.string().trim().max(60),
  requirements: z.string().trim().max(160),
  releaseDate: z.string().trim().max(40),
  featured: z.boolean(),
  trending: z.boolean(),
  verified: z.boolean(),
  status: z.enum(['draft', 'published', 'archived']),
  verifiedDownloads: z.string().trim().max(40),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(240),
});

export const versionFormSchema = z.object({
  versionName: z.string().trim().min(1, 'Version name is required').max(60),
  releaseDate: z.string().trim().min(1, 'Release date is required').max(40),
  fileSize: z.string().trim().max(60),
  requirements: z.string().trim().max(200),
  changelog: z.string().trim().max(3000),
  isLatest: z.boolean(),
});

export const downloadLinkFormSchema = z.object({
  versionId: z.string().trim().max(128),
  versionName: z.string().trim().max(60),
  platform: z.enum(['android', 'windows', 'macos', 'linux', 'web']),
  sourceName: z.string().trim().min(1, 'Source name is required').max(120),
  sourceUrl: httpsUrlSchema,
  mirrorType: z.enum(['official', 'store', 'mirror']),
  isActive: z.boolean(),
  isOfficial: z.boolean(),
  isDefault: z.boolean(),
});

export const screenshotFormSchema = z.object({
  imageUrl: z.string().trim().min(5).max(1000).regex(safeMediaRegex, 'Must be a valid HTTPS image URL or asset path'),
  altText: z.string().trim().min(1, 'Alt text is required').max(200),
  displayOrder: z.coerce.number().min(0).max(100),
});

export const reviewFormSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(4, 'Please write at least 4 characters').max(1500),
});

export const reportFormSchema = z.object({
  appId: z.string().trim().max(128).optional().default(''),
  appName: z.string().trim().max(120).optional().default(''),
  reportType: z.enum(['broken_link', 'copyright', 'malware', 'other']),
  message: z.string().trim().min(10, 'Please include at least 10 characters describing the issue').max(2000),
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Please enter a valid email address'),
});
