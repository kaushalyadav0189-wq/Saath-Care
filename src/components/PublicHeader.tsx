import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/dashboard'
  | '/parents'
  | '/reports'
  | '/requests'
  | '/profile'
  | '/settings'
  | '/admin'
  | '/support'
  | '/privacy'
  | '/terms';

interface PublicHeaderProps {
  onNavigate: (route: string) => void;
}

export function PublicHeader({ onNavigate }: PublicHeaderProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (target: string) => {
    setMobileOpen(false);
    if (target.startsWith('#')) {
      onNavigate('/');
      window.setTimeout(() => {
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      onNavigate(target);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-4">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          SaathCare
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleLink('#care-model')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Care Model
          </button>
          <button
            type="button"
            onClick={() => handleLink('#pricing')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('#consultation')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Consultation
          </button>
          <button
            type="button"
            onClick={() => handleLink('/support')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Support
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => handleLink(user ? '/dashboard' : '/login')}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : 'Sign In'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink('#care-model')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Care Model
          </button>
          <button
            type="button"
            onClick={() => handleLink('#pricing')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('#consultation')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Consultation
          </button>
          <button
            type="button"
            onClick={() => handleLink('/support')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Support
          </button>
          <button
            type="button"
            onClick={() => handleLink(user ? '/dashboard' : '/login')}
            className="mt-2 block w-full rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-teal-800"
          >
            {user ? 'Open Dashboard' : 'Sign In'}
          </button>
        </div>
      )}
    </header>
  );
}
