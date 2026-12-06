interface PublicFooterProps {
  onNavigate: (route: string) => void;
}

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              SaathCare
            </span>
            <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              On-ground care coordination for the parents of NRI families living independently in India. Launching in Bengaluru before expanding across Delhi NCR, Hyderabad, and Pune.
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
              Non-clinical coordination and family check-in service · Bengaluru Pilot Operations
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('/login')} className="hover:text-teal-700 dark:hover:text-teal-400">
                  Family Sign In
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/register')} className="hover:text-teal-700 dark:hover:text-teal-400">
                  Create Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/support')} className="hover:text-teal-700 dark:hover:text-teal-400">
                  Help & Support
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Legal & Safety</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-teal-700 dark:hover:text-teal-400">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-teal-700 dark:hover:text-teal-400">
                  Terms & Conditions
                </button>
              </li>
              <li>
                <span className="text-xs text-slate-500 dark:text-slate-500">
                  Care Desk: +91 80 4120 7780
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-500">
          <p>© {new Date().getFullYear()} SaathCare Family Care Services. All rights reserved.</p>
          <p>Bengaluru · Delhi NCR · Hyderabad · Pune</p>
        </div>
      </div>
    </footer>
  );
}
