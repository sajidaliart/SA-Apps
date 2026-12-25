import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, PackageOpen, Search, ShieldCheck } from 'lucide-react';
import { fetchCategories, fetchHomeSectionApps } from '../lib/firestoreApi';
import type { AppListing } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { AppCard } from '../components/AppCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { AdPlacement } from '../components/AdPlacement';
import { SeoHead } from '../components/SeoHead';
import { Button, EmptyState, SkeletonCard } from '../components/ui/primitives';

const HERO_IMAGE = '/src/assets/images/hero_appvault_showcase_1798166073583.jpg';

function SectionBlock({
  title,
  subtitle,
  viewAllTo,
  apps,
  variant = 'grid',
}: {
  title: string;
  subtitle?: string;
  viewAllTo: string;
  apps: AppListing[];
  variant?: 'grid' | 'compact' | 'featured';
}) {
  if (apps.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200/80 pb-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <Link
          to={viewAllTo}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap"
        >
          View all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div
        className={
          variant === 'compact'
            ? 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            : variant === 'featured'
              ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3'
              : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'
        }
      >
        {apps.map((app) => (
          <AppCard key={app.id} app={app} variant={variant} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [heroQuery, setHeroQuery] = useState('');

  const {
    data: sections,
    isLoading: appsLoading,
    isError: appsError,
  } = useQuery({
    queryKey: ['home-sections'],
    queryFn: fetchHomeSectionApps,
    staleTime: 60_000,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 120_000,
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const hasAnyApps = Boolean(sections && sections.latest.length > 0);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div>
      <SeoHead
        title="AppVault – Discover, Explore & Download Apps and Software"
        description="Discover trusted Android apps, Windows software, macOS tools, Linux utilities, and games linked directly to verified official developer sources."
        canonicalPath="/"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'AppVault',
            url: origin || 'https://appvault.example',
            description: 'Discover. Explore. Download. Verified software and application directory.',
            potentialAction: {
              '@type': 'SearchAction',
              target: `${origin}/search?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'AppVault',
            url: origin || 'https://appvault.example',
          },
        ]}
      />

      {/* Split Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-stretch gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-medium text-[#059669]">
              Discover. Explore. Download.
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl [text-wrap:balance]">
              Discover Your Favorite Apps &amp; Software
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              Browse verified Android apps, Windows utilities, open-source tools, and popular games. Every download links directly to official developer websites and authorized stores.
            </p>

            <form onSubmit={handleHeroSearch} className="mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search by app name, developer, or category..."
                  aria-label="Search AppVault catalog"
                  className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 px-6">
                Search
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to="/search?platform=android">
                <Button variant="outline" size="md">
                  Explore Apps
                </Button>
              </Link>
              <Link to="/search?platform=windows">
                <Button variant="outline" size="md">
                  Explore Software
                </Button>
              </Link>
              <Link to="/search?type=game" className="ml-1 text-sm font-medium text-[#0284C7] hover:underline">
                Browse Games →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full lg:min-h-[340px]">
              <img
                src={HERO_IMAGE}
                alt="Modern laptop and smartphone showcasing the AppVault cross-platform software directory"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Platform Quick Row */}
      <div className="border-b border-slate-200 bg-slate-50/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-4 py-3.5 text-sm no-scrollbar sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 whitespace-nowrap text-slate-600">
            <Link to="/search?platform=android" className="font-medium hover:text-[#0F172A]">Android APKs &amp; Store</Link>
            <Link to="/search?platform=windows" className="font-medium hover:text-[#0F172A]">Windows Installers</Link>
            <Link to="/search?platform=macos" className="font-medium hover:text-[#0F172A]">macOS Software</Link>
            <Link to="/search?platform=linux" className="font-medium hover:text-[#0F172A]">Linux Packages</Link>
            <Link to="/search?license=open_source" className="font-medium hover:text-[#0F172A]">Open Source</Link>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-500 md:inline-flex">
            <ShieldCheck className="h-4 w-4 text-[#059669]" />
            Official external source links only
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <AdPlacement slot="banner" />
      </div>

      {/* Loading State */}
      {appsLoading && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </section>
      )}

      {/* Error State */}
      {appsError && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <EmptyState
            title="Unable to load listings right now"
            description="Please refresh the page in a moment. If this issue persists, contact the site administrator."
          />
        </section>
      )}

      {/* Professional Empty Catalog State */}
      {!appsLoading && !appsError && !hasAnyApps && (
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <EmptyState
            icon={<PackageOpen className="h-10 w-10" />}
            title="The AppVault catalog is ready for listings"
            description={
              isAdmin
                ? 'No published applications exist yet. Open the Admin Dashboard to add your first app listing.'
                : 'No applications have been published yet. Administrators can sign in to populate verified software and app listings.'
            }
            action={
              isAdmin ? (
                <Link to="/admin">
                  <Button size="lg">Open Admin Dashboard</Button>
                </Link>
              ) : (
                <Link to="/login">
                  <Button variant="secondary" size="lg">Administrator Sign In</Button>
                </Link>
              )
            }
          />
        </section>
      )}

      {/* Real Database Homepage Sections */}
      {!appsLoading && hasAnyApps && sections && (
        <>
          <SectionBlock
            title="Featured Apps"
            subtitle="Editorially highlighted listings with verified official download sources"
            viewAllTo="/search?sort=popular"
            apps={sections.featured}
            variant="featured"
          />

          <SectionBlock
            title="Trending Apps"
            subtitle="Popular discoveries across mobile and desktop"
            viewAllTo="/search?sort=popular"
            apps={sections.trending}
            variant="grid"
          />

          <SectionBlock
            title="Latest Updates"
            subtitle="Recently added and updated releases in the catalog"
            viewAllTo="/search?sort=latest"
            apps={sections.latest}
            variant="compact"
          />

          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <AdPlacement slot="feed" />
          </div>

          <SectionBlock
            title="Android Apps"
            subtitle="Apps for phones and tablets from official developer pages and Google Play"
            viewAllTo="/search?platform=android"
            apps={sections.android}
          />

          <SectionBlock
            title="Windows Software"
            subtitle="Essential desktop utilities, media tools, and productivity suites"
            viewAllTo="/search?platform=windows"
            apps={sections.windows}
          />

          <SectionBlock
            title="Popular Games"
            subtitle="Games and game creation tools from verified publishers"
            viewAllTo="/search?type=game"
            apps={sections.games}
          />

          <SectionBlock
            title="Premium Applications"
            subtitle="Commercial software linked directly to official purchase and licensing pages"
            viewAllTo="/search?license=premium"
            apps={sections.premium}
          />

          <SectionBlock
            title="Free & Open-Source Software"
            subtitle="Free utilities and community-maintained open-source projects"
            viewAllTo="/search?license=free_or_oss"
            apps={sections.free}
          />
        </>
      )}

      {/* Browse Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200/80 pb-3">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
                Browse Categories
              </h2>
              <p className="mt-1 text-sm text-slate-500">Explore software organized by workflow and platform</p>
            </div>
            <Link
              to="/categories"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#0284C7] hover:text-[#0369A1]"
            >
              All categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {categories.slice(0, 12).map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A] transition-colors group-hover:bg-[#059669] group-hover:text-white">
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-semibold text-[#0F172A] group-hover:text-[#0284C7]">
                  {cat.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {cat.description || 'Browse listings'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
