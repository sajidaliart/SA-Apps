import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AppType, LicenseType, Platform } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

export function isValidSafeExternalUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getAppPath(app: { slug: string; appType: AppType }): string {
  if (app.appType === 'software') return `/software/${app.slug}`;
  if (app.appType === 'game') return `/game/${app.slug}`;
  return `/app/${app.slug}`;
}

export function getLicenseLabel(license: LicenseType): string {
  switch (license) {
    case 'free':
      return 'Free';
    case 'open_source':
      return 'Open Source';
    case 'freemium':
      return 'Freemium';
    case 'paid':
      return 'Paid';
    case 'free_trial':
      return 'Free Trial';
  }
}

export function getLicenseBadgeStyle(license: LicenseType): string {
  switch (license) {
    case 'free':
      return 'text-[#047857]';
    case 'open_source':
      return 'text-[#0369A1]';
    case 'freemium':
      return 'text-[#334155]';
    case 'paid':
      return 'text-[#B45309]';
    case 'free_trial':
      return 'text-[#4338CA]';
  }
}

export function getPlatformLabel(platform: Platform | 'web' | 'games' | 'all'): string {
  switch (platform) {
    case 'android':
      return 'Android';
    case 'windows':
      return 'Windows';
    case 'macos':
      return 'macOS';
    case 'linux':
      return 'Linux';
    case 'web':
      return 'Web';
    case 'games':
      return 'Games';
    case 'all':
      return 'All Platforms';
  }
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function getSafeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'external source';
  }
}

export function generateDocId(prefix: string): string {
  const clean = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${clean}_${Date.now().toString(36)}_${rand}`;
}
