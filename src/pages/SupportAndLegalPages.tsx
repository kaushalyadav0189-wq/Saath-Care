import React, { useState } from 'react';
import { PhoneCall, CheckCircle2, ArrowLeft } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidEmail } from '../lib/validation';

interface PageProps {
  onNavigate: (route: string) => void;
}

export function SupportPage({ onNavigate }: PageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('Care Plan & Pricing');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please provide at least 10 characters describing your question.');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          message: message.trim(),
        }),
      });
      const data = (await resp.json()) as { ticketId?: string; error?: string };
      if (!resp.ok) throw new Error(data.error || 'Could not submit support request.');
      setTicketId(data.ticketId || 'SC-TICKET');
      setMessage('');
      showToast('Support ticket logged.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send support inquiry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader onNavigate={onNavigate} />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-12">
        <button
          type="button"
          onClick={() => onNavigate(user ? '/dashboard' : '/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {user ? 'Back to Dashboard' : 'Back to Home'}
        </button>

        <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Help & Support
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400 max-w-2xl">
          Reach our Bengaluru Care Coordination Desk for onboarding questions, emergency escalation protocols, or subscription changes.
        </p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-medium text-sm">
                <PhoneCall className="w-4 h-4" />
                <span>Emergency Coordination Line</span>
              </div>
              <p className="mt-2 font-mono text-lg font-semibold text-slate-900 dark:text-white">
                +91 80 4120 7780
              </p>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Active subscribers have priority hospital liaison across Bengaluru (Manipal, Apollo, Fortis, Narayana Health). For life-threatening emergencies in India, call 108 / 112 immediately alongside notifying our desk.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div>
                <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  How are Bengaluru care partners vetted?
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every partner undergoes government ID verification, address checks, reference screening, and structured pilot training before their first home visit.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Does SaathCare provide nursing or medical advice?
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  No. SaathCare is a non-clinical coordination and companionship service. We escort parents to their own doctors, track prescriptions, and coordinate partner pharmacies.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  How do I receive visit reports?
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Photo-backed reports appear in your Family Dashboard immediately after each visit, and notifications can be sent via email or WhatsApp based on your Settings.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Send a message to our Care Desk
              </h2>
              {ticketId ? (
                <div className="mt-6 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                        Ticket {ticketId} received
                      </p>
                      <p className="mt-1 text-emerald-800 dark:text-emerald-300">
                        Our Bengaluru operations lead will reply to {email} within 4 business hours.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTicketId(null)}
                    className="mt-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                  {error && (
                    <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="sup-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Your Name
                      </label>
                      <input
                        id="sup-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="sup-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Email Address
                      </label>
                      <input
                        id="sup-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="sup-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Topic
                    </label>
                    <select
                      id="sup-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                    >
                      <option value="Care Plan & Pricing">Care Plan & Pricing</option>
                      <option value="Visit Report Inquiry">Visit Report Inquiry</option>
                      <option value="Emergency Coordination">Emergency Coordination</option>
                      <option value="Account & Authentication">Account & Authentication</option>
                      <option value="Hospital or Doctor Partnership">Hospital or Doctor Partnership</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sup-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Message
                    </label>
                    <textarea
                      id="sup-msg"
                      rows={4}
                      required
                      maxLength={1000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can our care coordination team help your family?"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Submitting...' : 'Send Support Request'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}

export function PrivacyPolicyPage({ onNavigate }: PageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader onNavigate={onNavigate} />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </button>
        <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Effective Date: September 30, 2026 · SaathCare Family Care Services
        </p>

        <div className="mt-8 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              SaathCare collects only the details required to coordinate on-ground parent visits in India: your account name, verified email address, country of residence, optional phone/WhatsApp contact, and the parent care profile you create (name, age, neighborhood, address, phone, preferred hospital, and chronic condition notes).
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              2. Strict PII Isolation & Database Security
            </h2>
            <p className="mt-2">
              Personal contact details (email, phone, WhatsApp) are stored in isolated user-private records and parent profiles protected by Cloud Firestore Security Rules. Only the authenticated owner of a family profile and authorized SaathCare operations administrators can access those records.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              3. Visit Photos & Care Reports
            </h2>
            <p className="mt-2">
              Visit photos and prescription audit summaries are uploaded solely to keep the NRI family informed. We never sell or share family health logs with third-party advertisers.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              4. Account Deletion & Data Rights
            </h2>
            <p className="mt-2">
              You may export, update, or permanently delete your SaathCare account and private profile data anytime from the Settings page after re-authenticating.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}

export function TermsPage({ onNavigate }: PageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader onNavigate={onNavigate} />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </button>
        <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Terms & Conditions
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Effective Date: September 30, 2026 · SaathCare Family Care Services
        </p>

        <div className="mt-8 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              1. Scope of Service
            </h2>
            <p className="mt-2">
              SaathCare provides non-clinical local care coordination: scheduled home check-ins, doctor appointment escorts, partner pharmacy coordination, routine errands, and emergency liaison in Bengaluru and planned metro hubs. SaathCare does not provide medical diagnosis, clinical treatment, or 24×7 nursing care.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              2. Parent Consent & Respectful Visits
            </h2>
            <p className="mt-2">
              Family subscribers confirm that the enrolled parent(s) in India consent to scheduled home visits and check-in calls by a vetted SaathCare partner.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              3. Subscription Billing & Cancellation
            </h2>
            <p className="mt-2">
              Monthly care plans (₹2,499, ₹3,499, or ₹4,499 per parent) cover planned monthly visits and coordination. Optional hospital stay add-ons and pharmacy medicine bills are passed through transparently with receipts. You may pause or cancel before the next billing cycle.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              4. Account Security
            </h2>
            <p className="mt-2">
              You are responsible for safeguarding your login credentials and completing email verification before enrolling parents or submitting care requests.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}

export function NotFoundPage({ onNavigate }: PageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader onNavigate={onNavigate} />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md text-center">
          <p className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-400">404</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Page not found
          </h1>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            The SaathCare route you requested does not exist or may have moved.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              Go Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/support')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Visit Support
            </button>
          </div>
        </div>
      </main>
      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
