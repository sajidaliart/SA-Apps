import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteSettings } from '../lib/firestoreApi';

export function AdPlacement({
  slot,
  className = '',
}: {
  slot: 'banner' | 'sidebar' | 'feed' | 'search';
  className?: string;
}) {
  const { data: settings } = useQuery({
    queryKey: ['site-settings'],
    queryFn: fetchSiteSettings,
    staleTime: 120_000,
  });

  if (!settings || !settings.adsEnabled) return null;

  const isEnabled =
    (slot === 'banner' && settings.homepageBannerEnabled) ||
    (slot === 'sidebar' && settings.detailSidebarAdEnabled) ||
    (slot === 'feed' && settings.listingFeedAdEnabled) ||
    (slot === 'search' && settings.searchAdEnabled);

  if (!isEnabled) return null;

  return (
    <aside
      aria-label="Sponsored advertisement"
      className={`rounded-xl border border-slate-200 bg-slate-50 px-4 py-5 text-center ${className}`}
    >
      <p className="text-[11px] font-medium tracking-wide text-slate-400">
        Advertisement
      </p>
      <div className="mt-2 flex min-h-[64px] items-center justify-center text-xs text-slate-500">
        {settings.adsenseClientId
          ? `Configured AdSense unit (${settings.adsenseClientId})`
          : 'Google AdSense placement ready — configure your client and slot IDs in Admin Settings.'}
      </div>
    </aside>
  );
}
