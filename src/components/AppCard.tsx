import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Star } from 'lucide-react';
import type { AppListing } from '../lib/types';
import { getAppPath, getLicenseBadgeStyle, getLicenseLabel, getPlatformLabel } from '../lib/utils';
import { AppIcon } from './AppIcon';

export function AppCard({
  app,
  variant = 'grid',
}: {
  app: AppListing;
  variant?: 'grid' | 'compact' | 'featured';
}) {
  const path = getAppPath(app);
  const avgRating = app.ratingCount > 0 ? (app.ratingSum / app.ratingCount).toFixed(1) : null;

  if (variant === 'compact') {
    return (
      <Link
        to={path}
        className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
      >
        <AppIcon src={app.iconUrl} alt={app.name} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-display text-sm font-semibold text-[#0F172A] group-hover:text-[#0284C7] transition-colors">
              {app.name}
            </h3>
            {app.verified && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" aria-label="Verified listing" />
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {app.categoryName} <span aria-hidden="true">·</span> {getPlatformLabel(app.platform)}
          </p>
          <p className="mt-1 flex items-center gap-2 text-xs">
            <span className={getLicenseBadgeStyle(app.licenseType) + ' font-medium'}>
              {getLicenseLabel(app.licenseType)}
            </span>
            {app.latestVersion && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {app.latestVersion}
                </span>
              </>
            )}
            {avgRating && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-0.5 font-medium text-slate-700 tabular-nums">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {avgRating}
                </span>
              </>
            )}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={path}
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
    >
      <div className="flex items-start gap-3.5">
        <AppIcon src={app.iconUrl} alt={app.name} size={variant === 'featured' ? 'lg' : 'md'} />
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-display text-[15px] font-semibold text-[#0F172A] group-hover:text-[#0284C7] transition-colors">
              {app.name}
            </h3>
            {app.verified && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-label="Verified listing" />
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">{app.developerName}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
            <span className={getLicenseBadgeStyle(app.licenseType) + ' font-medium'}>
              {getLicenseLabel(app.licenseType)}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{getPlatformLabel(app.platform)}</span>
          </div>
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
        {app.shortDescription}
      </p>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="truncate text-slate-500">
          {app.categoryName}
          {app.latestVersion ? (
            <>
              <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
              <span className="font-mono text-[11px] tabular-nums">{app.latestVersion}</span>
            </>
          ) : null}
        </span>
        {avgRating ? (
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#0F172A] tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {avgRating}
          </span>
        ) : (
          <span className="shrink-0 font-medium text-[#059669] group-hover:underline">
            View
          </span>
        )}
      </div>
    </Link>
  );
}
