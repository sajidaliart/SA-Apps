import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchCategories, searchPublishedApps, type SearchFilters } from '../lib/firestoreApi';
import type { AppType, LicenseType, Platform } from '../lib/types';
import { AppCard } from '../components/AppCard';
import { AdPlacement } from '../components/AdPlacement';
import { SeoHead } from '../components/SeoHead';
import { Button, EmptyState, Input, Label, Select, SkeletonCard } from '../components/ui/primitives';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = params.get('q') || '';
  const platform = (params.get('platform') || 'all') as Platform | 'all';
  const appType = (params.get('type') || 'all') as AppType | 'all';
  const license = (params.get('license') || 'all') as LicenseType | 'free_or_oss' | 'premium' | 'all';
  const categorySlug = params.get('category') || '';
  const sort = (params.get('sort') || (q ? 'relevance' : 'latest')) as NonNullable<SearchFilters['sort']>;
  const page = Number(params.get('page') || '1') || 1;

  const [queryInput, setQueryInput] = useState(q);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 120_000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['search', q, platform, appType, license, categorySlug, sort, page],
    queryFn: () =>
      searchPublishedApps({
        q,
        platform,
        appType,
        license,
        categorySlug,
        sort,
        page,
        pageSize: 12,
      }),
    staleTime: 30_000,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const clearFilters = () => {
    setQueryInput('');
    setParams({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', queryInput.trim());
  };

  const heading = q
    ? `Results for "${q}"`
    : platform !== 'all'
      ? `${platform.charAt(0).toUpperCase() + platform.slice(1)} Listings`
      : appType === 'game'
        ? 'Games'
        : license === 'premium'
          ? 'Premium Applications'
          : license === 'free_or_oss'
            ? 'Free & Open-Source Software'
            : 'Explore All Apps & Software';

  const filterSidebar = (
    <div className="space-y-5">
      <div>
        <Label htmlFor="filter-platform">Platform</Label>
        <Select
          id="filter-platform"
          value={platform}
          onChange={(e) => updateParam('platform', e.target.value)}
        >
          <option value="all">All Platforms</option>
          <option value="android">Android</option>
          <option value="windows">Windows</option>
          <option value="macos">macOS</option>
          <option value="linux">Linux</option>
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-type">Listing Type</Label>
        <Select
          id="filter-type"
          value={appType}
          onChange={(e) => updateParam('type', e.target.value)}
        >
          <option value="all">All Types</option>
          <option value="app">Mobile Apps</option>
          <option value="software">Desktop Software</option>
          <option value="game">Games</option>
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-license">License</Label>
        <Select
          id="filter-license"
          value={license}
          onChange={(e) => updateParam('license', e.target.value)}
        >
          <option value="all">Any License</option>
          <option value="free_or_oss">Free &amp; Open Source</option>
          <option value="free">Free</option>
          <option value="open_source">Open Source</option>
          <option value="freemium">Freemium</option>
          <option value="premium">Paid &amp; Free Trial</option>
          <option value="paid">Paid</option>
          <option value="free_trial">Free Trial</option>
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-category">Category</Label>
        <Select
          id="filter-category"
          value={categorySlug}
          onChange={(e) => updateParam('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-sort">Sort By</Label>
        <Select
          id="filter-sort"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
        >
          <option value="relevance">Relevance</option>
          <option value="latest">Latest Updates</option>
          <option value="popular">Popular</option>
          <option value="name">Alphabetical (A–Z)</option>
        </Select>
      </div>

      <Button variant="outline" size="sm" className="w-full" onClick={clearFilters}>
        Reset Filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={`${heading} | AppVault`}
        description="Search and filter verified Android apps, Windows software, macOS tools, Linux utilities, and games on AppVault."
        canonicalPath="/search"
      />

      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {isLoading ? 'Searching catalog...' : `${data?.total ?? 0} verified listing${data?.total === 1 ? '' : 's'} found`}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full gap-2 md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search name, developer, tag..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(true)}
            aria-label="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-display text-sm font-semibold text-[#0F172A]">Filters</h2>
            {filterSidebar}
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          <AdPlacement slot="search" className="mb-6" />

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((app) => (
                  <AppCard key={app.id} app={app} />
                ))}
              </div>

              {data.totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
                  <p className="text-xs text-slate-500 tabular-nums">
                    Page {data.page} of {data.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={data.page <= 1}
                      onClick={() => updateParam('page', String(data.page - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={data.page >= data.totalPages}
                      onClick={() => updateParam('page', String(data.page + 1))}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            <EmptyState
              title="No matching apps found"
              description="Try adjusting your search query or clearing one of the active filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear All Filters
                </Button>
              }
            />
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 lg:hidden">
          <div className="h-full w-80 max-w-full overflow-y-auto bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterSidebar}
            <Button className="mt-6 w-full" onClick={() => setMobileFiltersOpen(false)}>
              View Results
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
