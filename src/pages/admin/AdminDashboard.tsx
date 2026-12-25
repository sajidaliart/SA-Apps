import React, { useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExternalLink,
  Flag,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Link2,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  deleteAppListing,
  deleteCategory,
  deleteReportAdmin,
  fetchAdminOverviewStats,
  fetchAllAppsAdmin,
  fetchCategories,
  fetchDownloadEventsAdmin,
  fetchDownloadLinks,
  fetchReportsAdmin,
  fetchSiteSettings,
  fetchUsersAdmin,
  saveSiteSettings,
  setUserAdminRole,
  updateAppFlag,
  updateAppStatus,
  updateReportStatus,
  upsertAppListing,
  upsertCategory,
  upsertDownloadLink,
} from '../../lib/firestoreApi';
import { removeSampleApps, SAMPLE_APP_IDS, seedDefaultCategories } from '../../lib/seedData';
import type {
  AppListing,
  AppStatus,
  AppType,
  Category,
  CategoryPlatform,
  LicenseType,
  MirrorType,
  Platform,
  SiteSettings,
} from '../../lib/types';
import { DEFAULT_SITE_SETTINGS } from '../../lib/types';
import { formatTimestamp, getAppPath, getLicenseLabel, getPlatformLabel, getSafeHostname, isValidSafeExternalUrl, slugify } from '../../lib/utils';
import { appFormSchema, categoryFormSchema } from '../../lib/validation';
import { useAuth } from '../../context/AuthContext';
import { AppIcon } from '../../components/AppIcon';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from '../../components/CategoryIcon';
import { SeoHead } from '../../components/SeoHead';
import { Button, EmptyState, Input, Label, Modal, Select, Textarea } from '../../components/ui/primitives';
import { AppResourcesModal } from './AppResourcesModal';

type AdminTab = 'overview' | 'apps' | 'categories' | 'reports' | 'users' | 'settings';

const ICON_PRESETS = [
  { label: 'Media Icon', url: '/src/assets/images/app_icon_media_1798166073585.jpg' },
  { label: 'Utility Icon', url: '/src/assets/images/app_icon_utility_1798166073259.jpg' },
  { label: 'Creative Icon', url: '/src/assets/images/app_icon_creative_1798166074023.jpg' },
  { label: 'Game Icon', url: '/src/assets/images/app_icon_game_1798166074079.jpg' },
];

export function AdminDashboard() {
  const { user, authReady, isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [appSearch, setAppSearch] = useState('');
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppListing | null>(null);
  const [resourcesApp, setResourcesApp] = useState<AppListing | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [removingSamples, setRemovingSamples] = useState(false);
  const [loadingCats, setLoadingCats] = useState(false);
  const [showInlineCat, setShowInlineCat] = useState(false);
  const [inlineCatName, setInlineCatName] = useState('');
  const [inlineCatSaving, setInlineCatSaving] = useState(false);
  const [primaryLinkId, setPrimaryLinkId] = useState<string | null>(null);
  const [primaryLinkUrl, setPrimaryLinkUrl] = useState('');
  const [primaryLinkSource, setPrimaryLinkSource] = useState('');
  const [primaryLinkType, setPrimaryLinkType] = useState<MirrorType>('mirror');
  const [loadingPrimaryLink, setLoadingPrimaryLink] = useState(false);
  const [savingApp, setSavingApp] = useState(false);
  const activeEditIdRef = useRef<string | null>(null);

  // App Form State
  const [appForm, setAppForm] = useState({
    name: '',
    slug: '',
    shortDescription: '',
    fullDescription: '',
    iconUrl: '',
    developerName: '',
    developerWebsite: '',
    platform: 'android' as Platform,
    appType: 'app' as AppType,
    licenseType: 'free' as LicenseType,
    priceLabel: '',
    categoryId: '',
    tagsInput: '',
    featuresInput: '',
    whatsNew: '',
    latestVersion: '',
    fileSize: '',
    requirements: '',
    releaseDate: '',
    featured: false,
    trending: false,
    verified: true,
    status: 'published' as AppStatus,
    verifiedDownloads: '',
    seoTitle: '',
    seoDescription: '',
  });

  // Category Form State
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'FolderKanban',
    platform: 'all' as CategoryPlatform,
  });

  // Settings State
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminOverviewStats,
    enabled: authReady && isAdmin,
  });

  const { data: apps = [] } = useQuery({
    queryKey: ['admin-apps'],
    queryFn: () => fetchAllAppsAdmin(200),
    enabled: authReady && isAdmin,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    enabled: authReady && isAdmin,
  });

  const { data: downloadEvents = [] } = useQuery({
    queryKey: ['admin-downloads'],
    queryFn: () => fetchDownloadEventsAdmin(200),
    enabled: authReady && isAdmin,
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => fetchReportsAdmin(100),
    enabled: authReady && isAdmin,
  });

  const { data: usersList = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => fetchUsersAdmin(100),
    enabled: authReady && isAdmin,
  });

  useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const s = await fetchSiteSettings();
      if (!settingsLoaded) {
        setSettingsDraft(s);
        setSettingsLoaded(true);
      }
      return s;
    },
    enabled: authReady && isAdmin,
  });

  const topAppsChart = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of downloadEvents) {
      counts.set(ev.appName, (counts.get(ev.appName) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, clicks]) => ({ name: name.slice(0, 18), clicks }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 6);
  }, [downloadEvents]);

  if (!authReady) return null;
  if (!user) return <Navigate to="/login" state={{ from: '/admin' }} replace />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <SeoHead title="Restricted Area | AppVault" description="Administrator access required." noindex />
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your account does not have administrator permissions to access the AppVault management console.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="secondary">Return to Home</Button>
        </Link>
      </div>
    );
  }

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['admin-apps'] });
    queryClient.invalidateQueries({ queryKey: ['home-sections'] });
    queryClient.invalidateQueries({ queryKey: ['search'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const sampleAppsCount = apps.filter((a) =>
    (SAMPLE_APP_IDS as readonly string[]).includes(a.id)
  ).length;

  const handleRemoveSampleApps = async () => {
    setRemovingSamples(true);
    try {
      const removed = await removeSampleApps();
      refreshAll();
      toast.success(
        removed > 0
          ? `Removed ${removed} sample ${removed === 1 ? 'app' : 'apps'}.`
          : 'No sample apps found.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove sample apps.');
    } finally {
      setRemovingSamples(false);
    }
  };

  const openNewApp = () => {
    setEditingApp(null);
    setAppForm({
      name: '',
      slug: '',
      shortDescription: '',
      fullDescription: '',
      iconUrl: '',
      developerName: '',
      developerWebsite: '',
      platform: 'android',
      appType: 'app',
      licenseType: 'free',
      priceLabel: '',
      categoryId: categories[0]?.id || '',
      tagsInput: '',
      featuresInput: '',
      whatsNew: '',
      latestVersion: '',
      fileSize: '',
      requirements: '',
      releaseDate: new Date().toISOString().split('T')[0],
      featured: false,
      trending: false,
      verified: true,
      status: 'published',
      verifiedDownloads: '',
      seoTitle: '',
      seoDescription: '',
    });
    setShowInlineCat(false);
    setInlineCatName('');
    activeEditIdRef.current = null;
    setLoadingPrimaryLink(false);
    setPrimaryLinkId(null);
    setPrimaryLinkUrl('');
    setPrimaryLinkSource('');
    setPrimaryLinkType('mirror');
    setAppModalOpen(true);
  };

  const handleLoadDefaultCategories = async (selectInAppForm = false) => {
    setLoadingCats(true);
    try {
      const result = await seedDefaultCategories();
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      if (selectInAppForm) {
        setAppForm((prev) => ({ ...prev, categoryId: prev.categoryId || result.firstId }));
      }
      toast.success(
        result.added > 0
          ? `Added ${result.added} default categories.`
          : 'Default categories are already loaded.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to add default categories.');
    } finally {
      setLoadingCats(false);
    }
  };

  const handleInlineCreateCategory = async () => {
    const cleanName = inlineCatName.trim();
    const cleanSlug = slugify(cleanName);
    if (!cleanName || !cleanSlug) {
      toast.error('Enter a category name.');
      return;
    }
    setInlineCatSaving(true);
    try {
      const newId = await upsertCategory(null, {
        name: cleanName.slice(0, 80),
        slug: cleanSlug,
        description: `${cleanName} apps and software listings.`,
        icon: 'FolderKanban',
        platform: appForm.platform,
      });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setAppForm((prev) => ({ ...prev, categoryId: newId }));
      setInlineCatName('');
      setShowInlineCat(false);
      toast.success(`Category "${cleanName}" created and selected.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setInlineCatSaving(false);
    }
  };

  const openEditApp = async (app: AppListing) => {
    activeEditIdRef.current = app.id;
    setEditingApp(app);
    setPrimaryLinkId(null);
    setPrimaryLinkUrl('');
    setPrimaryLinkSource('');
    setPrimaryLinkType('mirror');
    setLoadingPrimaryLink(true);
    setAppForm({
      name: app.name,
      slug: app.slug,
      shortDescription: app.shortDescription,
      fullDescription: app.fullDescription || '',
      iconUrl: app.iconUrl || '',
      developerName: app.developerName,
      developerWebsite: app.developerWebsite || '',
      platform: app.platform,
      appType: app.appType,
      licenseType: app.licenseType,
      priceLabel: app.priceLabel || '',
      categoryId: app.categoryId,
      tagsInput: (app.tags || []).join(', '),
      featuresInput: (app.features || []).join('\n'),
      whatsNew: app.whatsNew || '',
      latestVersion: app.latestVersion || '',
      fileSize: app.fileSize || '',
      requirements: app.requirements || '',
      releaseDate: app.releaseDate || '',
      featured: Boolean(app.featured),
      trending: Boolean(app.trending),
      verified: Boolean(app.verified),
      status: app.status,
      verifiedDownloads: app.verifiedDownloads || '',
      seoTitle: app.seoTitle || '',
      seoDescription: app.seoDescription || '',
    });
    setAppModalOpen(true);
    try {
      const existingLinks = await fetchDownloadLinks(app.id);
      if (activeEditIdRef.current !== app.id) return;
      const def = existingLinks.find((l) => l.isDefault) || existingLinks[0];
      if (def) {
        setPrimaryLinkId(def.id);
        setPrimaryLinkUrl(def.sourceUrl);
        setPrimaryLinkSource(def.sourceName);
        setPrimaryLinkType(def.mirrorType);
      }
    } catch {
      // Non-blocking: admin can still edit app details or manage links in modal
    } finally {
      if (activeEditIdRef.current === app.id) {
        setLoadingPrimaryLink(false);
      }
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = appFormSchema.safeParse(appForm);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check app listing fields.');
      return;
    }
    const cleanDownloadUrl = primaryLinkUrl.trim();
    if (cleanDownloadUrl && !isValidSafeExternalUrl(cleanDownloadUrl)) {
      toast.error('Download link must be a valid HTTPS URL (starting with https://).');
      return;
    }
    const category = categories.find((c) => c.id === parsed.data.categoryId);
    if (!category) {
      toast.error('Please select a valid category (create a category first if none exist).');
      return;
    }
    if (savingApp) return;
    setSavingApp(true);
    try {
      const savedAppId = await upsertAppListing(
        editingApp?.id || null,
        {
          name: parsed.data.name,
          slug: parsed.data.slug,
          shortDescription: parsed.data.shortDescription,
          fullDescription: parsed.data.fullDescription,
          iconUrl: parsed.data.iconUrl,
          developerName: parsed.data.developerName,
          developerWebsite: parsed.data.developerWebsite,
          platform: parsed.data.platform,
          appType: parsed.data.appType,
          licenseType: parsed.data.licenseType,
          priceLabel: parsed.data.priceLabel,
          categoryId: category.id,
          categoryName: category.name,
          categorySlug: category.slug,
          tags: parsed.data.tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
          features: parsed.data.featuresInput.split('\n').map((f) => f.trim()).filter(Boolean),
          whatsNew: parsed.data.whatsNew,
          latestVersion: parsed.data.latestVersion,
          fileSize: parsed.data.fileSize,
          requirements: parsed.data.requirements,
          releaseDate: parsed.data.releaseDate,
          featured: parsed.data.featured,
          trending: parsed.data.trending,
          verified: parsed.data.verified,
          status: parsed.data.status,
          verifiedDownloads: parsed.data.verifiedDownloads,
          seoTitle: parsed.data.seoTitle,
          seoDescription: parsed.data.seoDescription,
        },
        editingApp ? { ratingSum: editingApp.ratingSum, ratingCount: editingApp.ratingCount } : undefined
      );

      if (cleanDownloadUrl) {
        const host = getSafeHostname(cleanDownloadUrl);
        await upsertDownloadLink(savedAppId, primaryLinkId, {
          versionId: '',
          versionName: parsed.data.latestVersion || 'Latest',
          platform: parsed.data.platform,
          sourceName: (primaryLinkSource.trim() || host).slice(0, 120),
          sourceUrl: cleanDownloadUrl,
          mirrorType: primaryLinkType,
          isActive: true,
          isOfficial: primaryLinkType === 'official' || primaryLinkType === 'store',
          isDefault: true,
        });
        queryClient.invalidateQueries({ queryKey: ['app-links', savedAppId] });
      }

      setAppModalOpen(false);
      refreshAll();
      toast.success(editingApp ? 'Listing updated.' : 'Listing created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save app listing.');
    } finally {
      setSavingApp(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = categoryFormSchema.safeParse(catForm);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check category fields.');
      return;
    }
    try {
      await upsertCategory(editingCat?.id || null, parsed.data);
      setCatModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success(editingCat ? 'Category updated.' : 'Category created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  const filteredApps = apps.filter((a) => {
    if (!appSearch.trim()) return true;
    const q = appSearch.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.developerName.toLowerCase().includes(q) ||
      a.categoryName.toLowerCase().includes(q) ||
      a.platform.toLowerCase().includes(q)
    );
  });

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'apps', label: 'Apps & Software', icon: <Layers className="h-4 w-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'reports', label: `Reports${stats?.openReports ? ` (${stats.openReports})` : ''}`, icon: <Flag className="h-4 w-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'settings', label: 'Ad Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title="Admin Dashboard | AppVault"
        description="AppVault administrative management dashboard."
        canonicalPath="/admin"
        noindex
      />

      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#059669]">Administration</p>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] sm:text-3xl">
            AppVault Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {sampleAppsCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={removingSamples}
              onClick={() => void handleRemoveSampleApps()}
              className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              <Trash2 className="h-4 w-4" />
              {removingSamples ? 'Removing...' : `Remove Sample Apps (${sampleAppsCount})`}
            </Button>
          )}
          <Button size="sm" onClick={openNewApp}>
            <Plus className="h-4 w-4" />
            Add Listing
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col no-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Viewport */}
        <div className="space-y-6 lg:col-span-9">
          {tab === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  { label: 'Published Apps', value: stats?.publishedApps ?? 0 },
                  { label: 'Draft Listings', value: stats?.draftApps ?? 0 },
                  { label: 'Categories', value: stats?.totalCategories ?? 0 },
                  { label: 'Download Clicks', value: stats?.totalDownloadClicks ?? 0 },
                  { label: 'Open Reports', value: stats?.openReports ?? 0 },
                  { label: 'Registered Users', value: stats?.totalUsers ?? 0 },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    Top Apps by Download Clicks
                  </h2>
                  {topAppsChart.length > 0 ? (
                    <div className="mt-4 h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topAppsChart}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                          <Tooltip />
                          <Bar dataKey="clicks" fill="#059669" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">
                      No download click events recorded yet. Clicks appear here when visitors select an external download link.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">Recent Reports</h2>
                  {reports.length > 0 ? (
                    <div className="mt-3 divide-y divide-slate-100">
                      {reports.slice(0, 5).map((rpt) => (
                        <div key={rpt.id} className="py-2.5 text-sm">
                          <div className="flex justify-between gap-2">
                            <span className="font-medium text-[#0F172A]">
                              {rpt.appName || 'General'} · {rpt.reportType.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-slate-500 capitalize">{rpt.status}</span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{rpt.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">No reports submitted yet.</p>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'apps' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Input
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Filter apps by name, developer, or platform..."
                  className="max-w-sm"
                />
                <Button size="sm" onClick={openNewApp}>
                  <Plus className="h-4 w-4" />
                  New App Listing
                </Button>
              </div>

              {filteredApps.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="px-4 py-3">Application</th>
                        <th className="px-4 py-3">Platform</th>
                        <th className="px-4 py-3">License</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Flags</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredApps.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <AppIcon src={app.iconUrl} alt={app.name} size="sm" />
                              <div className="min-w-0">
                                <Link to={getAppPath(app)} className="font-semibold text-[#0F172A] hover:text-[#0284C7]">
                                  {app.name}
                                </Link>
                                <p className="text-xs text-slate-500">{app.developerName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{getPlatformLabel(app.platform)}</td>
                          <td className="px-4 py-3 text-slate-600">{getLicenseLabel(app.licenseType)}</td>
                          <td className="px-4 py-3">
                            <Select
                              className="h-8 w-28 text-xs"
                              value={app.status}
                              onChange={async (e) => {
                                await updateAppStatus(app.id, e.target.value as AppStatus);
                                refreshAll();
                                toast.success('Status updated.');
                              }}
                            >
                              <option value="published">Published</option>
                              <option value="draft">Draft</option>
                              <option value="archived">Archived</option>
                            </Select>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 text-xs">
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateAppFlag(app.id, 'featured', !app.featured);
                                  refreshAll();
                                }}
                                className={app.featured ? 'font-semibold text-[#059669]' : 'text-slate-400 hover:text-slate-600'}
                              >
                                Featured
                              </button>
                              <span aria-hidden="true" className="text-slate-200">/</span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateAppFlag(app.id, 'trending', !app.trending);
                                  refreshAll();
                                }}
                                className={app.trending ? 'font-semibold text-[#0284C7]' : 'text-slate-400 hover:text-slate-600'}
                              >
                                Trending
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setResourcesApp(app)}
                                title="Manage links, versions & screenshots"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#059669]"
                              >
                                <Link2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditApp(app)}
                                title="Edit listing"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0284C7]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteAppListing(app.id);
                                  refreshAll();
                                  toast.success('Listing deleted.');
                                }}
                                title="Delete listing"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No app listings yet"
                  description="Add your first app or software listing to publish it on AppVault."
                  action={
                    <Button onClick={openNewApp}>
                      <Plus className="h-4 w-4" />
                      Add Listing
                    </Button>
                  }
                />
              )}
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loadingCats}
                  onClick={() => void handleLoadDefaultCategories(false)}
                >
                  <Sparkles className="h-4 w-4" />
                  {loadingCats ? 'Adding...' : 'Add Default Categories'}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingCat(null);
                    setCatForm({ name: '', slug: '', description: '', icon: 'FolderKanban', platform: 'all' });
                    setCatModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  New Category
                </Button>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <div key={cat.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A]">
                          <CategoryIcon name={cat.icon} className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-semibold text-[#0F172A]">{cat.name}</p>
                          <p className="text-xs text-slate-500">{getPlatformLabel(cat.platform)}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatForm({
                              name: cat.name,
                              slug: cat.slug,
                              description: cat.description,
                              icon: cat.icon,
                              platform: cat.platform,
                            });
                            setCatModalOpen(true);
                          }}
                          className="rounded p-1.5 text-slate-400 hover:text-[#0284C7]"
                          aria-label="Edit category"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCategory(cat.id);
                            queryClient.invalidateQueries({ queryKey: ['categories'] });
                            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                            toast.success('Category deleted.');
                          }}
                          className="rounded p-1.5 text-slate-400 hover:text-rose-600"
                          aria-label="Delete category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">{cat.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {reports.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No reports in the moderation queue.</p>
              ) : (
                reports.map((rpt) => (
                  <div key={rpt.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {rpt.appName || 'General Listing'} · {rpt.reportType.replace('_', ' ')}
                      </p>
                      <p className="text-sm text-slate-700">{rpt.message}</p>
                      <p className="text-xs text-slate-500">
                        {rpt.email ? `${rpt.email} · ` : ''}
                        {formatTimestamp(rpt.createdAt)} · Status: <span className="font-medium capitalize">{rpt.status}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await updateReportStatus(rpt.id, rpt.status === 'resolved' ? 'archived' : 'resolved');
                          queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
                          queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                          toast.success('Report updated.');
                        }}
                      >
                        {rpt.status === 'resolved' ? 'Archive' : 'Resolve'}
                      </Button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteReportAdmin(rpt.id);
                          queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
                          queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                          toast.success('Report deleted.');
                        }}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        aria-label="Delete report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Permissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{u.displayName}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 capitalize text-slate-700">{u.role}</td>
                      <td className="px-4 py-3 text-right">
                        {u.uid !== user.uid ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              const nextAdmin = u.role !== 'admin';
                              await setUserAdminRole(u, nextAdmin);
                              queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                              toast.success(nextAdmin ? 'Granted admin role.' : 'Revoked admin role.');
                            }}
                          >
                            {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">Current session</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await saveSiteSettings(settingsDraft);
                  queryClient.invalidateQueries({ queryKey: ['site-settings'] });
                  toast.success('Ad placement settings saved.');
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Unable to save settings.');
                }
              }}
              className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
            >
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  Google AdSense Placements
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Ads are always labeled clearly and never placed near download buttons.
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4 text-sm">
                <label className="flex items-center gap-2.5 font-medium text-[#0F172A]">
                  <input
                    type="checkbox"
                    checked={settingsDraft.adsEnabled}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, adsEnabled: e.target.checked })}
                  />
                  Enable ad placements globally
                </label>
                <div className="grid gap-2.5 pl-6 text-slate-700 sm:grid-cols-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.homepageBannerEnabled}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, homepageBannerEnabled: e.target.checked })}
                    />
                    Homepage banner
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.detailSidebarAdEnabled}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, detailSidebarAdEnabled: e.target.checked })}
                    />
                    App detail sidebar
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.listingFeedAdEnabled}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, listingFeedAdEnabled: e.target.checked })}
                    />
                    Between listing sections
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.searchAdEnabled}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, searchAdEnabled: e.target.checked })}
                    />
                    Search results page
                  </label>
                </div>
              </div>

              <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <Label>AdSense Client ID</Label>
                  <Input
                    value={settingsDraft.adsenseClientId || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, adsenseClientId: e.target.value })}
                    placeholder="ca-pub-xxxxxxxxxxxxxxxx"
                  />
                </div>
                <div>
                  <Label>Banner Slot ID</Label>
                  <Input
                    value={settingsDraft.adSlotBanner || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, adSlotBanner: e.target.value })}
                    placeholder="1234567890"
                  />
                </div>
              </div>

              <Button type="submit">Save Ad Settings</Button>
            </form>
          )}
        </div>
      </div>

      {/* Add / Edit App Modal */}
      <Modal
        open={appModalOpen}
        onClose={() => setAppModalOpen(false)}
        title={editingApp ? `Edit ${editingApp.name}` : 'Add New App or Software'}
        description="Provide accurate developer details, license labeling, and SEO fields."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveApp} className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Name</Label>
            <Input
              required
              value={appForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setAppForm((prev) => ({
                  ...prev,
                  name,
                  slug: editingApp ? prev.slug : slugify(name),
                }));
              }}
              placeholder="VLC Media Player"
            />
          </div>
          <div>
            <Label>URL Slug</Label>
            <Input
              required
              value={appForm.slug}
              onChange={(e) => setAppForm({ ...appForm, slug: slugify(e.target.value) })}
              placeholder="vlc-media-player"
            />
          </div>
          <div>
            <Label>Developer Name</Label>
            <Input
              required
              value={appForm.developerName}
              onChange={(e) => setAppForm({ ...appForm, developerName: e.target.value })}
              placeholder="VideoLAN"
            />
          </div>
          <div>
            <Label>Developer Website (HTTPS)</Label>
            <Input
              type="url"
              value={appForm.developerWebsite}
              onChange={(e) => setAppForm({ ...appForm, developerWebsite: e.target.value })}
              placeholder="https://www.videolan.org/"
            />
          </div>
          <div>
            <Label>Platform</Label>
            <Select value={appForm.platform} onChange={(e) => setAppForm({ ...appForm, platform: e.target.value as Platform })}>
              <option value="android">Android</option>
              <option value="windows">Windows</option>
              <option value="macos">macOS</option>
              <option value="linux">Linux</option>
            </Select>
          </div>
          <div>
            <Label>Listing Type</Label>
            <Select value={appForm.appType} onChange={(e) => setAppForm({ ...appForm, appType: e.target.value as AppType })}>
              <option value="app">Mobile App (/app/...)</option>
              <option value="software">Desktop Software (/software/...)</option>
              <option value="game">Game (/game/...)</option>
            </Select>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <Label className="mb-0">Category</Label>
              <button
                type="button"
                onClick={() => setShowInlineCat((prev) => !prev)}
                className="text-xs font-medium text-[#0284C7] hover:underline"
              >
                {showInlineCat ? 'Cancel' : '+ New category'}
              </button>
            </div>
            <Select
              value={appForm.categoryId}
              onChange={(e) => setAppForm({ ...appForm, categoryId: e.target.value })}
              required
            >
              <option value="">
                {categories.length === 0 ? 'No categories yet — add one below' : 'Select category...'}
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            {(showInlineCat || categories.length === 0) && (
              <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex gap-2">
                  <Input
                    value={inlineCatName}
                    onChange={(e) => setInlineCatName(e.target.value)}
                    placeholder="New category name (e.g. Communication)"
                    className="h-9 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleInlineCreateCategory();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={inlineCatSaving}
                    onClick={() => void handleInlineCreateCategory()}
                  >
                    {inlineCatSaving ? 'Adding...' : 'Add'}
                  </Button>
                </div>
                {categories.length === 0 && (
                  <button
                    type="button"
                    disabled={loadingCats}
                    onClick={() => void handleLoadDefaultCategories(true)}
                    className="text-xs font-medium text-[#059669] hover:underline disabled:opacity-50"
                  >
                    {loadingCats ? 'Loading default categories...' : 'Or add all default categories in one click'}
                  </button>
                )}
              </div>
            )}
          </div>
          <div>
            <Label>License Type</Label>
            <Select value={appForm.licenseType} onChange={(e) => setAppForm({ ...appForm, licenseType: e.target.value as LicenseType })}>
              <option value="free">Free</option>
              <option value="open_source">Open Source</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
              <option value="free_trial">Free Trial</option>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Icon URL (HTTPS or generated asset)</Label>
            <Input
              value={appForm.iconUrl}
              onChange={(e) => setAppForm({ ...appForm, iconUrl: e.target.value })}
              placeholder="https://... or pick a preset below"
            />
            <div className="mt-1.5 flex flex-wrap gap-3">
              {ICON_PRESETS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setAppForm({ ...appForm, iconUrl: p.url })}
                  className="text-xs font-medium text-[#0284C7] hover:underline"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Primary Download Link (Direct External File / Store)</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Paste a direct HTTPS file host link (e.g., appsenjoy.com), official website, or app store URL. Visitors clicking Download go straight to this link.
              </p>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <Label className="mb-0">Download URL (HTTPS)</Label>
                {isValidSafeExternalUrl(primaryLinkUrl.trim()) && (
                  <a
                    href={primaryLinkUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Test link
                  </a>
                )}
              </div>
              <Input
                type="url"
                value={primaryLinkUrl}
                disabled={loadingPrimaryLink}
                onChange={(e) => setPrimaryLinkUrl(e.target.value)}
                placeholder={loadingPrimaryLink ? 'Loading existing link...' : 'https://appsenjoy.com/f/hrZNAUUPhz/moviebox-4-0-05-1214-03'}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Source Name (optional)</Label>
                <Input
                  value={primaryLinkSource}
                  onChange={(e) => setPrimaryLinkSource(e.target.value)}
                  placeholder="appsenjoy.com / Official Site"
                />
              </div>
              <div>
                <Label>Source Type</Label>
                <Select
                  value={primaryLinkType}
                  onChange={(e) => setPrimaryLinkType(e.target.value as MirrorType)}
                >
                  <option value="mirror">File Host / Mirror (e.g. appsenjoy.com)</option>
                  <option value="official">Official Developer Website</option>
                  <option value="store">Authorized App Store</option>
                </Select>
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label>Short Description</Label>
            <Input
              required
              maxLength={240}
              value={appForm.shortDescription}
              onChange={(e) => setAppForm({ ...appForm, shortDescription: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Full Description</Label>
            <Textarea
              value={appForm.fullDescription}
              onChange={(e) => setAppForm({ ...appForm, fullDescription: e.target.value })}
            />
          </div>
          <div>
            <Label>Latest Version</Label>
            <Input value={appForm.latestVersion} onChange={(e) => setAppForm({ ...appForm, latestVersion: e.target.value })} placeholder="3.0.21" />
          </div>
          <div>
            <Label>File Size (only if verified)</Label>
            <Input value={appForm.fileSize} onChange={(e) => setAppForm({ ...appForm, fileSize: e.target.value })} placeholder="Leave blank if varies" />
          </div>
          <div>
            <Label>Requirements</Label>
            <Input value={appForm.requirements} onChange={(e) => setAppForm({ ...appForm, requirements: e.target.value })} placeholder="Windows 10+ / Android 8+" />
          </div>
          <div>
            <Label>Price Note (for paid/commercial)</Label>
            <Input value={appForm.priceLabel} onChange={(e) => setAppForm({ ...appForm, priceLabel: e.target.value })} placeholder="Free & Open Source" />
          </div>
          <div>
            <Label>Tags (comma-separated, max 10)</Label>
            <Input value={appForm.tagsInput} onChange={(e) => setAppForm({ ...appForm, tagsInput: e.target.value })} placeholder="video, player, open-source" />
          </div>
          <div>
            <Label>Verified Downloads (optional)</Label>
            <Input value={appForm.verifiedDownloads} onChange={(e) => setAppForm({ ...appForm, verifiedDownloads: e.target.value })} placeholder="Leave empty if unverified" />
          </div>
          <div className="sm:col-span-2">
            <Label>Key Features (one per line, max 12)</Label>
            <Textarea value={appForm.featuresInput} onChange={(e) => setAppForm({ ...appForm, featuresInput: e.target.value })} />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={appForm.status} onChange={(e) => setAppForm({ ...appForm, status: e.target.value as AppStatus })}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </Select>
          </div>
          <div className="flex flex-wrap items-end gap-4 pb-2 text-xs text-slate-700">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={appForm.featured} onChange={(e) => setAppForm({ ...appForm, featured: e.target.checked })} />
              Featured
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={appForm.trending} onChange={(e) => setAppForm({ ...appForm, trending: e.target.checked })} />
              Trending
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={appForm.verified} onChange={(e) => setAppForm({ ...appForm, verified: e.target.checked })} />
              Verified
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setAppModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={savingApp || loadingPrimaryLink}>
              {savingApp ? 'Saving...' : loadingPrimaryLink ? 'Loading...' : editingApp ? 'Save Changes' : 'Create Listing'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? `Edit ${editingCat.name}` : 'Create Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <Label>Category Name</Label>
            <Input
              required
              value={catForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setCatForm((prev) => ({ ...prev, name, slug: editingCat ? prev.slug : slugify(name) }));
              }}
            />
          </div>
          <div>
            <Label>Slug</Label>
            <Input required value={catForm.slug} onChange={(e) => setCatForm({ ...catForm, slug: slugify(e.target.value) })} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Platform</Label>
              <Select value={catForm.platform} onChange={(e) => setCatForm({ ...catForm, platform: e.target.value as CategoryPlatform })}>
                <option value="all">All Platforms</option>
                <option value="android">Android</option>
                <option value="windows">Windows</option>
                <option value="macos">macOS</option>
                <option value="linux">Linux</option>
                <option value="games">Games</option>
              </Select>
            </div>
            <div>
              <Label>Icon</Label>
              <Select value={catForm.icon} onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}>
                {CATEGORY_ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingCat ? 'Save Category' : 'Create Category'}</Button>
          </div>
        </form>
      </Modal>

      <AppResourcesModal app={resourcesApp} onClose={() => setResourcesApp(null)} />
    </div>
  );
}
