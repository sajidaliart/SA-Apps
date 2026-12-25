import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  deleteAppScreenshot,
  deleteAppVersion,
  deleteDownloadLink,
  fetchAppScreenshots,
  fetchAppVersions,
  fetchDownloadLinks,
  upsertAppScreenshot,
  upsertAppVersion,
  upsertDownloadLink,
} from '../../lib/firestoreApi';
import type { AppListing, LinkPlatform, MirrorType } from '../../lib/types';
import { downloadLinkFormSchema, screenshotFormSchema, versionFormSchema } from '../../lib/validation';
import { Button, Input, Label, Modal, Select, Textarea } from '../../components/ui/primitives';

const ASSET_PRESETS = [
  { label: 'Showcase Banner', url: '/src/assets/images/screenshot_showcase_1798166073903.jpg' },
  { label: 'Hero Workspace', url: '/src/assets/images/hero_appvault_showcase_1798166073583.jpg' },
];

export function AppResourcesModal({
  app,
  onClose,
}: {
  app: AppListing | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'links' | 'versions' | 'screenshots'>('links');

  // Link state
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [linkPlatform, setLinkPlatform] = useState<LinkPlatform>(app?.platform || 'android');
  const [mirrorType, setMirrorType] = useState<MirrorType>('official');
  const [versionName, setVersionName] = useState('');
  const [isOfficial, setIsOfficial] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [testingUrl, setTestingUrl] = useState(false);

  // Version state
  const [verName, setVerName] = useState('');
  const [verDate, setVerDate] = useState(new Date().toISOString().split('T')[0]);
  const [verSize, setVerSize] = useState('');
  const [verReq, setVerReq] = useState('');
  const [verLog, setVerLog] = useState('');
  const [verLatest, setVerLatest] = useState(true);

  // Screenshot state
  const [shotUrl, setShotUrl] = useState('');
  const [shotAlt, setShotAlt] = useState('');
  const [shotOrder, setShotOrder] = useState(1);

  const appId = app?.id || '';

  const { data: links = [] } = useQuery({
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

  if (!app) return null;

  const handleTestUrl = async () => {
    setTestingUrl(true);
    try {
      const res = await fetch('/api/validate-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sourceUrl.trim() }),
      });
      const json = (await res.json()) as { valid?: boolean; error?: string; hostname?: string };
      if (json.valid) toast.success(`Valid HTTPS URL on ${json.hostname}`);
      else toast.error(json.error || 'URL rejected.');
    } catch {
      toast.error('Unable to validate URL right now.');
    } finally {
      setTestingUrl(false);
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = downloadLinkFormSchema.safeParse({
      versionId: '',
      versionName,
      platform: linkPlatform,
      sourceName,
      sourceUrl,
      mirrorType,
      isActive: true,
      isOfficial,
      isDefault,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check download link details.');
      return;
    }
    try {
      await upsertDownloadLink(app.id, null, parsed.data);
      setSourceName('');
      setSourceUrl('');
      setVersionName('');
      queryClient.invalidateQueries({ queryKey: ['app-links', app.id] });
      toast.success('Download link added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save link.');
    }
  };

  const handleAddVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = versionFormSchema.safeParse({
      versionName: verName,
      releaseDate: verDate,
      fileSize: verSize,
      requirements: verReq,
      changelog: verLog,
      isLatest: verLatest,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check version details.');
      return;
    }
    try {
      await upsertAppVersion(app.id, null, parsed.data);
      setVerName('');
      setVerSize('');
      setVerReq('');
      setVerLog('');
      queryClient.invalidateQueries({ queryKey: ['app-versions', app.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-apps'] });
      toast.success('Version saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save version.');
    }
  };

  const handleAddScreenshot = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = screenshotFormSchema.safeParse({
      imageUrl: shotUrl,
      altText: shotAlt,
      displayOrder: shotOrder,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check screenshot details.');
      return;
    }
    try {
      await upsertAppScreenshot(app.id, null, parsed.data);
      setShotUrl('');
      setShotAlt('');
      setShotOrder((prev) => prev + 1);
      queryClient.invalidateQueries({ queryKey: ['app-shots', app.id] });
      toast.success('Screenshot added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save screenshot.');
    }
  };

  return (
    <Modal
      open={Boolean(app)}
      onClose={onClose}
      title={`Manage Resources: ${app.name}`}
      description="Configure external HTTPS download sources, version releases, and gallery screenshots."
      maxWidth="max-w-3xl"
    >
      <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1">
        {(
          [
            ['links', `Download Links (${links.length})`],
            ['versions', `Versions (${versions.length})`],
            ['screenshots', `Screenshots (${screenshots.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === key ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'links' && (
        <div className="space-y-6">
          <form onSubmit={handleAddLink} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <Label>Source Name</Label>
              <Input
                required
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Official VideoLAN Website"
              />
            </div>
            <div>
              <Label>Platform</Label>
              <Select value={linkPlatform} onChange={(e) => setLinkPlatform(e.target.value as LinkPlatform)}>
                <option value="android">Android</option>
                <option value="windows">Windows</option>
                <option value="macos">macOS</option>
                <option value="linux">Linux</option>
                <option value="web">Web</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>External Download URL (HTTPS only)</Label>
              <div className="flex gap-2">
                <Input
                  required
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://www.videolan.org/vlc/"
                />
                <Button variant="outline" size="md" disabled={testingUrl || !sourceUrl} onClick={() => void handleTestUrl()}>
                  {testingUrl ? 'Checking...' : 'Validate'}
                </Button>
              </div>
            </div>
            <div>
              <Label>Source Type</Label>
              <Select value={mirrorType} onChange={(e) => setMirrorType(e.target.value as MirrorType)}>
                <option value="official">Official Website</option>
                <option value="store">Authorized App Store</option>
                <option value="mirror">File Host / Mirror (e.g. appsenjoy.com)</option>
              </Select>
            </div>
            <div>
              <Label>Version Label (optional)</Label>
              <Input
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                placeholder="e.g., 3.0.21"
              />
            </div>
            <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={isOfficial} onChange={(e) => setIsOfficial(e.target.checked)} />
                Official source
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
                Set as primary default
              </label>
              <Button type="submit" size="sm" className="ml-auto">
                <Plus className="h-4 w-4" />
                Add Link
              </Button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {links.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">No download links added yet.</p>
            ) : (
              links.map((lnk) => (
                <div key={lnk.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium text-[#0F172A]">
                      <span>{lnk.sourceName}</span>
                      {lnk.isDefault && <span className="text-xs text-[#059669]">Default</span>}
                      {!lnk.isActive && <span className="text-xs text-rose-600">Disabled</span>}
                    </p>
                    <p className="truncate font-mono text-xs text-slate-500">{lnk.sourceUrl}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a href={lnk.sourceUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Open external URL">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await upsertDownloadLink(app.id, lnk.id, { ...lnk, isActive: !lnk.isActive });
                        queryClient.invalidateQueries({ queryKey: ['app-links', app.id] });
                        toast.success(lnk.isActive ? 'Link disabled.' : 'Link enabled.');
                      }}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {lnk.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDownloadLink(app.id, lnk.id);
                        queryClient.invalidateQueries({ queryKey: ['app-links', app.id] });
                        toast.success('Link deleted.');
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                      aria-label="Delete link"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'versions' && (
        <div className="space-y-6">
          <form onSubmit={handleAddVersion} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <Label>Version Name</Label>
              <Input required value={verName} onChange={(e) => setVerName(e.target.value)} placeholder="3.0.21" />
            </div>
            <div>
              <Label>Release Date</Label>
              <Input required type="date" value={verDate} onChange={(e) => setVerDate(e.target.value)} />
            </div>
            <div>
              <Label>File Size (optional)</Label>
              <Input value={verSize} onChange={(e) => setVerSize(e.target.value)} placeholder="42 MB" />
            </div>
            <div>
              <Label>Requirements</Label>
              <Input value={verReq} onChange={(e) => setVerReq(e.target.value)} placeholder="Windows 10 / 11" />
            </div>
            <div className="sm:col-span-2">
              <Label>Changelog</Label>
              <Textarea value={verLog} onChange={(e) => setVerLog(e.target.value)} placeholder="Key improvements and fixes..." />
            </div>
            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={verLatest} onChange={(e) => setVerLatest(e.target.checked)} />
                Update app’s latest version summary
              </label>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add Version
              </Button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {versions.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">No version history added yet.</p>
            ) : (
              versions.map((ver) => (
                <div key={ver.id} className="flex items-center justify-between gap-3 p-3.5 text-sm">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#0F172A]">
                      {ver.versionName}
                      {ver.isLatest && (
                        <span className="ml-2 inline-flex items-center gap-1 font-sans text-[#059669]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Latest
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ver.releaseDate} {ver.fileSize ? `· ${ver.fileSize}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAppVersion(app.id, ver.id);
                      queryClient.invalidateQueries({ queryKey: ['app-versions', app.id] });
                      toast.success('Version removed.');
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    aria-label="Delete version"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'screenshots' && (
        <div className="space-y-6">
          <form onSubmit={handleAddScreenshot} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <Label>Image URL (HTTPS or generated asset)</Label>
              <Input
                required
                value={shotUrl}
                onChange={(e) => setShotUrl(e.target.value)}
                placeholder="https://example.com/screenshot.jpg"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {ASSET_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setShotUrl(preset.url)}
                    className="text-xs font-medium text-[#0284C7] hover:underline"
                  >
                    Use {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label>Alt Text</Label>
                <Input
                  required
                  value={shotAlt}
                  onChange={(e) => setShotAlt(e.target.value)}
                  placeholder="Main dashboard screen showing timeline editor"
                />
              </div>
              <div>
                <Label>Display Order</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={shotOrder}
                  onChange={(e) => setShotOrder(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add Screenshot
              </Button>
            </div>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            {screenshots.map((shot) => (
              <div key={shot.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img
                  src={shot.imageUrl}
                  alt={shot.altText}
                  referrerPolicy="no-referrer"
                  className="h-36 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 p-3 text-xs">
                  <span className="truncate text-slate-600">{shot.altText}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAppScreenshot(app.id, shot.id);
                      queryClient.invalidateQueries({ queryKey: ['app-shots', app.id] });
                      toast.success('Screenshot removed.');
                    }}
                    className="rounded p-1 text-slate-400 hover:text-rose-600"
                    aria-label="Delete screenshot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
