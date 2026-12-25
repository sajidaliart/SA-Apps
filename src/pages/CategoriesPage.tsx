import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { fetchCategories, fetchCategoryBySlug, searchPublishedApps } from '../lib/firestoreApi';
import { getPlatformLabel } from '../lib/utils';
import { CategoryIcon } from '../components/CategoryIcon';
import { AppCard } from '../components/AppCard';
import { SeoHead } from '../components/SeoHead';
import { Button, EmptyState, SkeletonCard } from '../components/ui/primitives';

export function CategoriesPage() {
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 120_000,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Software & App Categories | AppVault"
        description="Browse AppVault categories including Android apps, Windows utilities, media players, communication tools, photo editors, and games."
        canonicalPath="/categories"
      />
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">Categories</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Explore applications and software grouped by platform and use case.
      </p>

      {isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : categories.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A] transition-colors group-hover:bg-[#059669] group-hover:text-white">
                <CategoryIcon name={cat.icon} className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-semibold text-[#0F172A] group-hover:text-[#0284C7]">
                  {cat.name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{getPlatformLabel(cat.platform)}</p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {cat.description || 'Browse applications in this category.'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="No categories created yet"
            description="Categories can be added from the Admin Dashboard."
          />
        </div>
      )}
    </div>
  );
}

export function CategoryDetailPage() {
  const { slug = '' } = useParams();

  const { data: category, isLoading: catLoading } = useQuery({
    queryKey: ['category', slug],
    queryFn: () => fetchCategoryBySlug(slug),
    enabled: Boolean(slug),
  });

  const { data: appsData, isLoading: appsLoading } = useQuery({
    queryKey: ['category-apps', slug],
    queryFn: () => searchPublishedApps({ categorySlug: slug, pageSize: 24 }),
    enabled: Boolean(slug),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={`${category?.name || slug} | AppVault`}
        description={category?.description || `Download verified software in the ${slug} category on AppVault.`}
        canonicalPath={`/category/${slug}`}
      />

      <nav className="mb-6 flex items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-[#0F172A]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <Link to="/categories" className="hover:text-[#0F172A]">Categories</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-[#0F172A]">{category?.name || slug}</span>
      </nav>

      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            {category?.name || (catLoading ? 'Loading...' : 'Category')}
          </h1>
          {category?.description && (
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{category.description}</p>
          )}
        </div>
        <Link to="/categories">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Categories
          </Button>
        </Link>
      </div>

      {appsLoading || catLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : appsData && appsData.items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {appsData.items.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No listings in this category yet"
          description="Published applications assigned to this category will appear here automatically."
          action={
            <Link to="/search">
              <Button variant="outline">Browse All Listings</Button>
            </Link>
          }
        />
      )}
    </div>
  );
}
