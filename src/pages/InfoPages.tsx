import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchCategories, fetchPublishedApps, submitReport } from '../lib/firestoreApi';
import type { ReportType } from '../lib/types';
import { getAppPath } from '../lib/utils';
import { reportFormSchema } from '../lib/validation';
import { SeoHead } from '../components/SeoHead';
import { Button, Input, Label, Select, Textarea } from '../components/ui/primitives';

function LegalShell({
  title,
  description,
  canonicalPath,
  children,
}: {
  title: string;
  description: string;
  canonicalPath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead title={`${title} | AppVault`} description={description} canonicalPath={canonicalPath} />
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">{title}</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 sm:p-8">
        {children}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <LegalShell
      title="About AppVault"
      description="Learn about AppVault's mission to connect users with verified official software download sources."
      canonicalPath="/about"
    >
      <p>
        AppVault is a clean, transparent software and application discovery directory built to help users find trustworthy Android apps, Windows software, macOS tools, Linux utilities, and games.
      </p>
      <p>
        Rather than repackaging or re-hosting installers, AppVault directs every download click to verified official developer websites, open-source project repositories, or authorized application stores.
      </p>
      <p>
        We clearly label software licensing (Free, Open Source, Freemium, Paid, and Free Trial) and never represent commercial software as free unless explicitly authorized by the publisher.
      </p>
    </LegalShell>
  );
}

export function ContactPage() {
  return (
    <LegalShell
      title="Contact AppVault"
      description="Reach the AppVault moderation and editorial team."
      canonicalPath="/contact"
    >
      <p>
        Have a listing update, partnership inquiry, or developer verification request? Use our reporting form so our moderation team can track and resolve your message quickly.
      </p>
      <div className="pt-2">
        <Link to="/report">
          <Button>Submit a Message or Report</Button>
        </Link>
      </div>
    </LegalShell>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      description="How AppVault handles account information, saved favorites, and report submissions."
      canonicalPath="/privacy"
    >
      <p>
        AppVault collects only the minimum data needed to operate user accounts, favorites, reviews, and moderation reports.
      </p>
      <p>
        When you sign in, your email address and profile details are strictly isolated so only you and authorized site administrators can access them. Email addresses submitted with broken-link or DMCA reports are never shown publicly.
      </p>
      <p>
        When you follow an external download link, you are leaving AppVault and entering the developer or store website governed by that third party’s privacy policy.
      </p>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      description="Terms governing the use of the AppVault directory and external software links."
      canonicalPath="/terms"
    >
      <p>
        AppVault is a discovery directory that links to external software sources. All application names, icons, trademarks, and binaries remain the property of their respective owners.
      </p>
      <p>
        You agree not to submit fraudulent reports, malicious URLs, copyrighted infringing content, or automated abuse against AppVault services.
      </p>
      <p>
        Always verify file signatures, system requirements, and publisher domains before installing software downloaded from any external site.
      </p>
    </LegalShell>
  );
}

export function DmcaPage() {
  return (
    <LegalShell
      title="DMCA & Copyright Policy"
      description="How rights holders can request link review or removal on AppVault."
      canonicalPath="/dmca"
    >
      <p>
        AppVault respects intellectual property rights and prohibits cracked, pirated, or unauthorized premium software listings.
      </p>
      <p>
        If you believe a listing on AppVault links to unauthorized material or infringes your copyright, please submit a copyright report with the listing name, your contact email, and proof of ownership or authorized representation.
      </p>
      <div className="pt-2">
        <Link to="/report?type=copyright">
          <Button>File a Copyright / DMCA Notice</Button>
        </Link>
      </div>
    </LegalShell>
  );
}

export function ReportPage() {
  const [reportType, setReportType] = useState<ReportType>('broken_link');
  const [appName, setAppName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reportFormSchema.safeParse({
      appId: '',
      appName,
      reportType,
      message,
      email,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Please check your input.');
      return;
    }
    setSubmitting(true);
    try {
      await submitReport(parsed.data);
      toast.success('Report submitted. Thank you for helping keep AppVault safe.');
      setAppName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LegalShell
      title="Report an App or Link"
      description="Report a broken external link, copyright notice, or safety issue to AppVault."
      canonicalPath="/report"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="page-report-type">Report Type</Label>
          <Select
            id="page-report-type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
          >
            <option value="broken_link">Broken or outdated download link</option>
            <option value="copyright">Copyright / DMCA takedown request</option>
            <option value="malware">Suspicious or unsafe software source</option>
            <option value="other">General inquiry or listing correction</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="page-report-app">App or Software Name (optional)</Label>
          <Input
            id="page-report-app"
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            placeholder="e.g., VLC Media Player"
          />
        </div>
        <div>
          <Label htmlFor="page-report-email">Contact Email (optional, kept private)</Label>
          <Input
            id="page-report-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <Label htmlFor="page-report-message">Details</Label>
          <Textarea
            id="page-report-message"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Please share details about the issue, broken URL, or ownership verification..."
          />
        </div>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Report'}
        </Button>
      </form>
    </LegalShell>
  );
}

export function SitemapPage() {
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const { data: apps = [] } = useQuery({ queryKey: ['sitemap-apps'], queryFn: () => fetchPublishedApps(100) });

  return (
    <LegalShell
      title="HTML Sitemap"
      description="Complete index of AppVault pages, categories, and published software listings."
      canonicalPath="/sitemap"
    >
      <div>
        <h2 className="font-display text-base font-semibold text-[#0F172A]">Core Pages</h2>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 text-[#0284C7]">
          <li><Link to="/" className="hover:underline">Home</Link></li>
          <li><Link to="/search" className="hover:underline">Search &amp; Explore</Link></li>
          <li><Link to="/categories" className="hover:underline">Categories</Link></li>
          <li><Link to="/about" className="hover:underline">About Us</Link></li>
          <li><Link to="/contact" className="hover:underline">Contact</Link></li>
          <li><Link to="/dmca" className="hover:underline">DMCA Policy</Link></li>
          <li><Link to="/report" className="hover:underline">Report an App</Link></li>
          <li><a href="/sitemap.xml" className="hover:underline">XML Sitemap</a></li>
        </ul>
      </div>

      {categories.length > 0 && (
        <div className="border-t border-slate-100 pt-5">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Categories</h2>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 text-[#0284C7]">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link to={`/category/${cat.slug}`} className="hover:underline">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {apps.length > 0 && (
        <div className="border-t border-slate-100 pt-5">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Published Listings</h2>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 text-[#0284C7]">
            {apps.map((app) => (
              <li key={app.id}>
                <Link to={getAppPath(app)} className="hover:underline">
                  {app.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </LegalShell>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <SeoHead
        title="Page Not Found | AppVault"
        description="The page you requested could not be found on AppVault."
        noindex
      />
      <p className="font-mono text-sm font-medium text-[#059669]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#0F172A]">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The app listing or page you are looking for may have moved or does not exist.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button>Return Home</Button>
        </Link>
        <Link to="/search">
          <Button variant="outline">Search Catalog</Button>
        </Link>
      </div>
    </div>
  );
}
