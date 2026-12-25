import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  Flag,
  Globe,
  Heart,
  Link2,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  checkIsFavorite,
  createAppReview,
  deleteAppReview,
  fetchAppBySlug,
  fetchAppReviews,
  fetchAppScreenshots,
  fetchAppVersions,
  fetchDownloadLinks,
  recordDownloadEvent,
  searchPublishedApps,
  toggleFavorite,
  upsertDownloadLink,
} from '../lib/firestoreApi';
import type { DownloadLink, MirrorType } from '../lib/types';
import {
  formatTimestamp,
  getAppPath,
  getLicenseBadgeStyle,
  getLicenseLabel,
  getPlatformLabel,
  getSafeHostname,
  isValidSafeExternalUrl,
} from '../lib/utils';
import { reviewFormSchema } from '../lib/validation';
import { useAuth } from '../context/AuthContext';
import { AppIcon } from '../components/AppIcon';
import { AppCard } from '../components/AppCard';
import { AdPlacement } from '../components/AdPlacement';
import { ReportModal } from '../components/ReportModal';
import { SeoHead } from '../components/SeoHead';
import { Button, EmptyState, Input, Label, Modal, Select, Textarea } from '../components/ui/primitives';

export function AppDetailPage() {
  const { slug = '' } = useParams();
  const { user, profile, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [reportOpen, setReportOpen] = useState(false);
  const [activeShot, setActiveShot] = useState<{ imageUrl: string; altText: string } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkSource, setNewLinkSource] = useState('');
  const [newLinkType, setNewLinkType] = useState<MirrorType>('mirror');
  const [savingLink, setSavingLink] = useState(false);

  const { data: app, isLoading } = useQuery({
    queryKey: ['app-detail', slug, isAdmin],
    queryFn: () => fetchAppBySlug(slug, isAdmin),
    enabled: Boolean(slug),
  });

  const appId = app?.id || '';

  const {
    data: links = [],
    isLoading: isLinksLoading,
    error: linksError,
  } = useQuery({
    queryKey: ['app-links', appId],
    queryFn: () => fetchDownloadLinks(appId),
    enabled: Boolean(appId),
  });

  const { data: versions = [] } = useQuery({
    queryKey: ['app-versions', appId],
    queryFn: () => fetchAppVersions(appId),
    enabled: Boolean(appId),
  });

  const { data: screenshots = [] } = useQuery({
    queryKey: ['app-shots', appId],
    queryFn: () => fetchAppScreenshots(appId),
    enabled: Boolean(appId),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['app-reviews', appId],
    queryFn: () => fetchAppReviews(appId),
    enabled: Boolean(appId),
  });

  const { data: similarData } = useQuery({
    queryKey: ['similar-apps', app?.categorySlug],
    queryFn: () => searchPublishedApps({ categorySlug: app?.categorySlug, pageSize: 5 }),
    enabled: Boolean(app?.categorySlug),
  });

  const { data: isFav = false, isLoading: isFavLoading } = useQuery({
    queryKey: ['is-favorite', user?.uid, appId],
    queryFn: () => checkIsFavorite(user!.uid, appId),
    enabled: Boolean(user?.uid && appId),
  });

  const favMutation = useMutation({
    mutationFn: () => toggleFavorite(app!, isFav),
    onSuccess: (next) => {
      queryClient.setQueryData(['is-favorite', user?.uid, appId], next);
      queryClient.invalidateQueries({ queryKey: ['favorites', user?.uid] });
      toast.success(next ? 'Saved to favorites.' : 'Removed from favorites.');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Unable to update favorites.'),
  });

  const reviewMutation = useMutation({
    mutationFn: () => createAppReview(appId, profile?.displayName || user?.displayName || 'Member', rating, comment),
    onSuccess: () => {
      setComment('');
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ['app-reviews', appId] });
      toast.success('Review published.');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Unable to post review.'),
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-40 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Application not found"
          description="This listing may have been moved, archived, or not yet published."
          action={
            <Link to="/search">
              <Button>Browse Catalog</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const activeLinks = links.filter((l) => l.isActive && isValidSafeExternalUrl(l.sourceUrl));
  const fallbackWebsiteLink: DownloadLink | null =
    activeLinks.length === 0 && app.developerWebsite && isValidSafeExternalUrl(app.developerWebsite)
      ? {
          id: 'developer_website',
          appId: app.id,
          versionName: app.latestVersion || '',
          platform: app.platform,
          sourceName: `Official Website (${getSafeHostname(app.developerWebsite)})`,
          sourceUrl: app.developerWebsite,
          mirrorType: 'official',
          isActive: true,
          isOfficial: true,
          isDefault: true,
        }
      : null;
  const displayLinks = activeLinks.length > 0 ? activeLinks : fallbackWebsiteLink ? [fallbackWebsiteLink] : [];
  const primaryLink = displayLinks.find((l) => l.isDefault) || displayLinks[0] || null;
  const similarApps = (similarData?.items || []).filter((a) => a.id !== app.id).slice(0, 4);

  const avgReviewRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleDownloadClick = (link: DownloadLink) => {
    if (!link.isActive || !isValidSafeExternalUrl(link.sourceUrl)) {
      toast.error('This download link is currently unavailable.');
      return;
    }
    void recordDownloadEvent({
      appId: app.id,
      appName: app.name,
      versionId: link.versionId,
      sourceId: link.id,
      sourceName: link.sourceName,
      platform: link.platform,
    });
  };

  const handleQuickAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = newLinkUrl.trim();
    if (!isValidSafeExternalUrl(cleanUrl)) {
      toast.error('Enter a valid HTTPS URL starting with https://');
      return;
    }
    setSavingLink(true);
    try {
      const host = getSafeHostname(cleanUrl);
      await upsertDownloadLink(app.id, null, {
        versionId: '',
        versionName: app.latestVersion || 'Latest',
        platform: app.platform,
        sourceName: (newLinkSource.trim() || host).slice(0, 120),
        sourceUrl: cleanUrl,
        mirrorType: newLinkType,
        isActive: true,
        isOfficial: newLinkType === 'official' || newLinkType === 'store',
        isDefault: activeLinks.length === 0,
      });
      await queryClient.invalidateQueries({ queryKey: ['app-links', app.id] });
      setNewLinkUrl('');
      setNewLinkSource('');
      setNewLinkType('mirror');
      setAddLinkOpen(false);
      toast.success('Download link saved. Users can now download directly.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save download link.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reviewFormSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check your review.');
      return;
    }
    reviewMutation.mutate();
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonicalPath = getAppPath(app);
  const softwareJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name,
    operatingSystem: getPlatformLabel(app.platform),
    applicationCategory: app.categoryName,
    description: app.shortDescription,
    author: { '@type': 'Organization', name: app.developerName },
  };
  if (app.latestVersion) softwareJsonLd.softwareVersion = app.latestVersion;
  if (app.licenseType === 'free' || app.licenseType === 'open_source') {
    softwareJsonLd.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
  }
  if (reviews.length > 0 && avgReviewRating) {
    softwareJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgReviewRating,
      reviewCount: String(reviews.length),
    };
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={app.seoTitle || `${app.name} – ${getPlatformLabel(app.platform)} Download Info`}
        description={app.seoDescription || app.shortDescription}
        canonicalPath={canonicalPath}
        jsonLd={[
          softwareJsonLd,
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
              { '@type': 'ListItem', position: 2, name: app.categoryName, item: `${origin}/category/${app.categorySlug}` },
              { '@type': 'ListItem', position: 3, name: app.name, item: `${origin}${canonicalPath}` },
            ],
          },
        ]}
      />

      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-[#0F172A]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <Link to={`/category/${app.categorySlug}`} className="hover:text-[#0F172A]">
          {app.categoryName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-[#0F172A]">{app.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Content */}
        <div className="space-y-8 lg:col-span-8">
          {/* App Header Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <AppIcon src={app.iconUrl} alt={app.name} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                    {app.name}
                  </h1>
                  {app.verified && (
                    <CheckCircle2 className="h-5 w-5 text-[#059669]" aria-label="Verified listing" />
                  )}
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  By <span className="font-medium text-[#0F172A]">{app.developerName}</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                  <Link to={`/category/${app.categorySlug}`} className="text-[#0284C7] hover:underline">
                    {app.categoryName}
                  </Link>
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className={`font-semibold ${getLicenseBadgeStyle(app.licenseType)}`}>
                    {getLicenseLabel(app.licenseType)}
                    {app.priceLabel ? ` (${app.priceLabel})` : ''}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>{getPlatformLabel(app.platform)}</span>
                  {app.latestVersion && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono tabular-nums">v{app.latestVersion}</span>
                    </>
                  )}
                  {avgReviewRating && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#0F172A] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {avgReviewRating} ({reviews.length})
                      </span>
                    </>
                  )}
                  {app.verifiedDownloads && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="tabular-nums">{app.verifiedDownloads} downloads</span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700">
                  {app.shortDescription}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {isLinksLoading ? (
                    <Button size="lg" disabled>
                      <Download className="h-4 w-4" />
                      Loading Download...
                    </Button>
                  ) : primaryLink ? (
                    <a
                      href={primaryLink.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleDownloadClick(primaryLink)}
                      className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#059669] px-5 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
                    >
                      <Download className="h-4 w-4" />
                      {app.licenseType === 'paid' ? 'Visit Official Store' : 'Download Now'}
                    </a>
                  ) : isAdmin ? (
                    <Button size="lg" onClick={() => setAddLinkOpen(true)}>
                      <Link2 className="h-4 w-4" />
                      Add Download Link
                    </Button>
                  ) : (
                    <Button size="lg" variant="outline" disabled>
                      <Download className="h-4 w-4" />
                      Download Unavailable
                    </Button>
                  )}

                  {isAdmin && primaryLink && (
                    <Button variant="outline" size="lg" onClick={() => setAddLinkOpen(true)}>
                      <Link2 className="h-4 w-4" />
                      Add Link
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="lg"
                    disabled={Boolean(user && (isFavLoading || favMutation.isPending))}
                    onClick={() => {
                      if (!user) {
                        toast.info('Please sign in to save favorites.');
                        return;
                      }
                      favMutation.mutate();
                    }}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                    {favMutation.isPending ? 'Saving...' : isFav ? 'Saved' : 'Favorite'}
                  </Button>

                  <Button variant="ghost" size="md" onClick={() => setReportOpen(true)}>
                    <Flag className="h-4 w-4" />
                    Report Link
                  </Button>
                </div>
              </div>
            </div>

            {primaryLink ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  External download source: <strong>{getSafeHostname(primaryLink.sourceUrl)}</strong>. AppVault does not host this file and links directly to the configured external source.
                </span>
              </div>
            ) : !isLinksLoading ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {linksError
                    ? 'Could not load download sources right now. Please refresh and try again.'
                    : isAdmin
                      ? 'No download link is attached to this listing yet. Click "Add Download Link" above to add your direct HTTPS download URL.'
                      : 'A download link has not been added for this listing yet. Please check back soon.'}
                </span>
              </div>
            ) : null}
          </section>

          {/* Screenshots */}
          {screenshots.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-xl font-semibold text-[#0F172A]">Screenshots</h2>
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {screenshots.map((shot) => (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => setActiveShot({ imageUrl: shot.imageUrl, altText: shot.altText })}
                    className="h-52 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] sm:h-60"
                  >
                    <img
                      src={shot.imageUrl}
                      alt={shot.altText}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-auto max-w-[420px] object-cover transition-transform hover:scale-[1.02]"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Description */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">About {app.name}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
              {app.fullDescription || app.shortDescription}
            </div>

            {app.features && app.features.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="font-display text-base font-semibold text-[#0F172A]">Key Features</h3>
                <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  {app.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {app.whatsNew && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="font-display text-base font-semibold text-[#0F172A]">What’s New</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {app.whatsNew}
                </p>
              </div>
            )}
          </section>

          {/* All Download Sources & Mirrors */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6" id="download-sources">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">External Download Sources</h2>
            <p className="mt-1 text-xs text-slate-500">
              Choose an authorized source or file host mirror below. Every external link opens directly in a new tab.
            </p>
            {displayLinks.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {displayLinks.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0F172A]">
                        <span>{lnk.sourceName}</span>
                        {lnk.isOfficial && (
                          <span className="text-xs font-medium text-[#059669]">Official</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {getPlatformLabel(lnk.platform)}
                        {lnk.versionName ? ` · v${lnk.versionName}` : ''}
                        {` · ${lnk.mirrorType} · ${getSafeHostname(lnk.sourceUrl)}`}
                      </p>
                    </div>
                    <a
                      href={lnk.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleDownloadClick(lnk)}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 text-xs font-medium transition-colors ${
                        lnk.isDefault
                          ? 'bg-[#059669] text-white hover:bg-[#047857]'
                          : 'border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50'
                      }`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No active download sources are currently configured for this listing.
              </p>
            )}
          </section>

          {/* Version History */}
          {versions.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">Versions</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 pr-4">Version</th>
                      <th className="py-2.5 pr-4">Release Date</th>
                      <th className="py-2.5 pr-4">File Size</th>
                      <th className="py-2.5">Requirements</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {versions.map((ver) => (
                      <tr key={ver.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                          {ver.versionName}
                          {ver.isLatest && <span className="ml-2 font-sans text-[#059669]">Latest</span>}
                        </td>
                        <td className="py-3 pr-4 text-slate-600 tabular-nums">{ver.releaseDate}</td>
                        <td className="py-3 pr-4 text-slate-600 tabular-nums">{ver.fileSize || '—'}</td>
                        <td className="py-3 text-slate-600">{ver.requirements || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* User Reviews */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Reviews {reviews.length > 0 ? `(${reviews.length})` : ''}
            </h2>

            {user ? (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3 border-b border-slate-100 pb-6">
                <div className="max-w-[180px]">
                  <Label htmlFor="review-rating">Your Rating</Label>
                  <Select
                    id="review-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Good</option>
                    <option value={3}>3 — Average</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="review-comment">Your Review</Label>
                  <Textarea
                    id="review-comment"
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with this app..."
                  />
                </div>
                <Button type="submit" size="sm" disabled={reviewMutation.isPending}>
                  {reviewMutation.isPending ? 'Posting...' : 'Post Review'}
                </Button>
              </form>
            ) : (
              <p className="mt-3 border-b border-slate-100 pb-5 text-sm text-slate-600">
                <Link to="/login" className="font-medium text-[#0284C7] hover:underline">
                  Sign in
                </Link>{' '}
                to share a review for {app.name}.
              </p>
            )}

            {reviews.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <article key={rev.id} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{rev.authorName}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-medium text-[#0F172A] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {rev.rating}.0
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTimestamp(rev.createdAt)}</span>
                        </p>
                      </div>
                      {(user?.uid === rev.userId || isAdmin) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAppReview(app.id, rev.id);
                            queryClient.invalidateQueries({ queryKey: ['app-reviews', appId] });
                            toast.success('Review deleted.');
                          }}
                          aria-label="Delete review"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No reviews yet. Be the first to review this listing.</p>
            )}
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">App Information</h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Developer</dt>
                <dd className="text-right font-medium text-[#0F172A]">{app.developerName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">License</dt>
                <dd className={`text-right font-medium ${getLicenseBadgeStyle(app.licenseType)}`}>
                  {getLicenseLabel(app.licenseType)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Platform</dt>
                <dd className="text-right font-medium text-[#0F172A]">{getPlatformLabel(app.platform)}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Latest Version</dt>
                <dd className="text-right font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                  {app.latestVersion || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">File Size</dt>
                <dd className="text-right text-[#0F172A] tabular-nums">{app.fileSize || 'Varies by source'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Release Date</dt>
                <dd className="text-right text-[#0F172A] tabular-nums">{app.releaseDate || '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Updated</dt>
                <dd className="text-right text-[#0F172A] tabular-nums">{formatTimestamp(app.updatedAt)}</dd>
              </div>
              {app.requirements && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Requirements</dt>
                  <dd className="text-right text-[#0F172A]">{app.requirements}</dd>
                </div>
              )}
              {app.developerWebsite && isValidSafeExternalUrl(app.developerWebsite) && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Official Website</dt>
                  <dd className="text-right">
                    <a
                      href={app.developerWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0284C7] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {getSafeHostname(app.developerWebsite)}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <AdPlacement slot="sidebar" />

          {app.tags && app.tags.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Related Topics</h2>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-sm text-[#0284C7]">
                {app.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/search?q=${encodeURIComponent(tag)}`}
                    className="hover:underline"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Similar Apps */}
      {similarApps.length > 0 && (
        <section className="mt-12 border-t border-slate-200 pt-8">
          <h2 className="mb-5 font-display text-xl font-semibold text-[#0F172A]">Similar Applications</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similarApps.map((sim) => (
              <AppCard key={sim.id} app={sim} />
            ))}
          </div>
        </section>
      )}

      {/* Screenshot Lightbox */}
      <Modal
        open={Boolean(activeShot)}
        onClose={() => setActiveShot(null)}
        title={activeShot?.altText || 'Screenshot preview'}
        maxWidth="max-w-4xl"
      >
        {activeShot && (
          <img
            src={activeShot.imageUrl}
            alt={activeShot.altText}
            referrerPolicy="no-referrer"
            className="w-full rounded-lg border border-slate-200"
          />
        )}
      </Modal>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        appId={app.id}
        appName={app.name}
      />

      {/* Quick Add Download Link Modal (Admins only) */}
      {isAdmin && (
        <Modal
          open={addLinkOpen}
          onClose={() => setAddLinkOpen(false)}
          title={`Add Download Link for ${app.name}`}
          description="Paste your direct HTTPS file host link (e.g., appsenjoy.com), official website, or app store URL."
        >
          <form onSubmit={handleQuickAddLink} className="space-y-4">
            <div>
              <Label htmlFor="quick-download-url">Download URL (HTTPS)</Label>
              <Input
                id="quick-download-url"
                type="url"
                required
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://appsenjoy.com/f/hrZNAUUPhz/moviebox-4-0-05-1214-03"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="quick-source-name">Source Name (optional)</Label>
                <Input
                  id="quick-source-name"
                  value={newLinkSource}
                  onChange={(e) => setNewLinkSource(e.target.value)}
                  placeholder="appsenjoy.com"
                />
              </div>
              <div>
                <Label htmlFor="quick-source-type">Source Type</Label>
                <Select
                  id="quick-source-type"
                  value={newLinkType}
                  onChange={(e) => setNewLinkType(e.target.value as MirrorType)}
                >
                  <option value="mirror">File Host / Mirror (e.g. appsenjoy.com)</option>
                  <option value="official">Official Developer Website</option>
                  <option value="store">Authorized App Store</option>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddLinkOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingLink}>
                {savingLink ? 'Saving...' : 'Save & Enable Download'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
