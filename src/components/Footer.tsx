import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#0F172A]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669] text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12" />
                  <path d="m7 10 5 5 5-5" />
                  <path d="M5 19h14" />
                </svg>
              </span>
              <span>AppVault</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Discover. Explore. Download. Verified directory linking directly to official developer websites and authorized stores.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">Explore</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li><Link to="/search?platform=android" className="hover:text-[#0F172A]">Android Apps</Link></li>
              <li><Link to="/search?platform=windows" className="hover:text-[#0F172A]">Windows Software</Link></li>
              <li><Link to="/search?type=game" className="hover:text-[#0F172A]">Games</Link></li>
              <li><Link to="/search?license=free_or_oss" className="hover:text-[#0F172A]">Free &amp; Open Source</Link></li>
              <li><Link to="/categories" className="hover:text-[#0F172A]">Categories</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">Company &amp; Policies</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li><Link to="/about" className="hover:text-[#0F172A]">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-[#0F172A]">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-[#0F172A]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#0F172A]">Terms of Service</Link></li>
              <li><Link to="/dmca" className="hover:text-[#0F172A]">DMCA / Copyright Policy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">Support &amp; Safety</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li><Link to="/report" className="hover:text-[#0F172A]">Report an App</Link></li>
              <li><Link to="/sitemap" className="hover:text-[#0F172A]">Sitemap</Link></li>
              <li>
                <a href="/sitemap.xml" className="hover:text-[#0F172A]">
                  XML Sitemap
                </a>
              </li>
              <li>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-[#0F172A]">
                  GitHub
                </a>
              </li>
              <li>
                <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="hover:text-[#0F172A]">
                  X (Twitter)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {year} AppVault. All trademarks and software belong to their respective developers.</p>
          <p>AppVault does not host third-party installer files.</p>
        </div>
      </div>
    </footer>
  );
}
