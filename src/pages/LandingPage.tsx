import React, { useState } from 'react';
import { ArrowRight, Check, ShieldCheck, Calendar, FileCheck2, PhoneCall } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { PublicFooter } from '../components/PublicFooter';
import { EditorialImage } from '../components/EditorialImage';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createConsultation } from '../services/firestoreService';
import { isValidEmail } from '../lib/validation';
import { PLAN_CATALOG, PlanTier, SUPPORTED_CITIES, SupportedCity } from '../types/saathcare';

interface LandingPageProps {
  onNavigate: (route: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [nriName, setNriName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [nriCountry, setNriCountry] = useState('United States');
  const [parentCity, setParentCity] = useState<SupportedCity>('Bengaluru');
  const [preferredSlot, setPreferredSlot] = useState('Saturday 9:30 AM IST (Evening US / Morning UAE)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleBookConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (nriName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (user && user.emailVerified) {
        const docId = await createConsultation(user.uid, {
          nriName,
          email,
          nriCountry,
          parentCity,
          preferredSlot,
          notes,
        });
        setBookingRef(docId.toUpperCase());
        showToast('Consultation saved to your SaathCare family dashboard.', 'success');
      } else {
        const resp = await fetch('/api/consultations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nriName: nriName.trim(),
            email: email.trim(),
            nriCountry: nriCountry.trim(),
            parentCity,
            preferredSlot,
            notes: notes.trim(),
          }),
        });
        const data = (await resp.json()) as { referenceId?: string; error?: string };
        if (!resp.ok) {
          throw new Error(data.error || 'Unable to schedule consultation.');
        }
        setBookingRef(data.referenceId || 'SC-CONFIRMED');
        showToast('20-minute care consultation booked.', 'success');
      }
      setNotes('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit consultation request.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToConsultation = () => {
    document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <PublicHeader onNavigate={onNavigate} />

      <main className="flex-1">
        {/* Hero Section: Balanced 2-column split */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400 tracking-wide">
                Bengaluru Care Hub · Built for NRI Families in US, UK, Canada & UAE
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Your parents live alone in India. Know they are cared for, with proof.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                SaathCare pairs a vetted local care partner with your parents in Bengaluru—handling monthly home check-ins, doctor escorts, prescription refills, and emergency coordination while sending photo-backed reports straight to you.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToConsultation}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Book Free 20-Min Care Call
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/dashboard' : '/register')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {user ? 'Go to Family Dashboard' : 'Create Family Account'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[420px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                <EditorialImage
                  src="/src/assets/images/hero_bengaluru_parents_1796571835389.jpg"
                  alt="Older Indian couple enjoying morning tea on a sunlit Bengaluru balcony"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column grounding strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 dark:border-slate-800 pt-8">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Benchmark Subscription</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                ₹3,499<span className="text-sm font-normal text-slate-500 dark:text-slate-400"> / mo</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Approx. USD 40 per parent</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Accountable Visits</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                2+ <span className="text-sm font-normal text-slate-500 dark:text-slate-400">visits / mo</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Photo-backed WhatsApp & dashboard log</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Bengaluru Pilot Standard</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                4.0+ <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/ 5.0</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Rated by both parent and NRI child</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Emergency Coordination</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                24×7 <span className="text-sm font-normal text-slate-500 dark:text-slate-400">escalation</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Cross-timezone hospital liaison</p>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento */}
        <section id="care-model" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Built for Both the NRI Buyer and the Parent in India
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Replace frantic midnight phone calls with verified on-ground care.
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Phone calls rarely reveal a lapsed prescription or a skipped lab test. SaathCare assigns one vetted local care partner who shows up in person and reports back clearly.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Feature 01 (col-span-2) */}
              <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>01. Monthly Home Check-Ins</span>
                      <span aria-hidden="true">·</span>
                      <span>Photo Report</span>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-semibold text-slate-900 dark:text-white">
                      Vitals, pill-box audit, and real proof after every visit
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every visit follows a structured checklist—blood pressure, sugar log check, expiry audit on active prescriptions, and household safety notes—delivered to your dashboard and WhatsApp.
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-3 text-xs font-medium text-teal-700 dark:text-teal-400">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Catches expired prescriptions before emergencies</span>
                  </div>
                </div>
                <div className="min-h-[240px]">
                  <EditorialImage
                    src="/src/assets/images/care_partner_visit_1796571837301.jpg"
                    alt="Care partner reviewing weekly pill organizer with an elderly mother in Bengaluru"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Feature 02 */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-hidden flex flex-col">
                <div className="h-48">
                  <EditorialImage
                    src="/src/assets/images/doctor_escort_care_1796571836995.jpg"
                    alt="Care attendant escorting an elderly father outside a Bengaluru clinic"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>02. Doctor Appointment Escorts</span>
                      <span aria-hidden="true">·</span>
                      <span>OPD Support</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Door-to-door hospital accompaniment
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      No parent waits alone in hospital queues. Partners manage registration, bridge you in by voice/video during the consult, and upload the updated prescription.
                    </p>
                  </div>
                </div>
              </div>

              {/* Feature 03 */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-hidden flex flex-col">
                <div className="h-48">
                  <EditorialImage
                    src="/src/assets/images/nri_family_update_1796571836921.jpg"
                    alt="NRI daughter reviewing her parents' photo visit report abroad"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>03. Family Shared Visibility</span>
                    <span aria-hidden="true">·</span>
                    <span>Cross-Timezone</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    One shared care timeline for siblings abroad
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Review past visit photos, rate care quality from both sides, and request pharmacy refills or routine errands from any time zone.
                  </p>
                </div>
              </div>

              {/* Feature 04 (col-span-2) */}
              <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>04. Safeguards & Scope Clarity</span>
                      <span aria-hidden="true">·</span>
                      <span>Background Vetted</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                      Structured vetting and honest boundaries
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every Bengaluru care partner completes identity verification, background screening, and checklist training before visiting a home.
                    </p>
                  </div>
                  <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>Included: Monthly visits, doctor escorts, partner pharmacy delivery, errands, and emergency coordination.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <PhoneCall className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>Excluded: 24×7 ICU/home nursing or clinical diagnosis (we coordinate directly with your parent's hospital and physician).</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="border-t border-slate-200 dark:border-slate-800 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Transparent Monthly Subscriptions
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Simple plans per parent, billed monthly
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                Start with a free 20-minute consultation to tailor the care checklist. Cancel or adjust plans anytime.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {(Object.keys(PLAN_CATALOG) as PlanTier[]).map((tierKey) => {
                const plan = PLAN_CATALOG[tierKey];
                const isRecommended = tierKey === 'standard_3499';
                return (
                  <div
                    key={tierKey}
                    className={`rounded-xl border p-6 flex flex-col justify-between bg-white dark:bg-slate-900 ${
                      isRecommended
                        ? 'border-teal-700 dark:border-teal-500 ring-1 ring-teal-700/20 dark:ring-teal-500/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{plan.audience}</span>
                        <span>{plan.visitsPerMonth}</span>
                      </div>
                      <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                        {plan.name}
                      </h3>
                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                          ₹{plan.inrMonthly.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          / parent / mo (~USD {plan.usdApprox})
                        </span>
                      </div>
                      <ul className="mt-6 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5 text-sm text-slate-600 dark:text-slate-300">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(user ? '/parents' : '/register')}
                      className={`mt-8 w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                        isRecommended
                          ? 'bg-teal-700 text-white hover:bg-teal-800'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {user ? 'Configure Parent Plan' : 'Get Started'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Free 20-Minute Consultation Booking Section */}
        <section id="consultation" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  Free 20-Minute Care-Plan Call
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                  Design your parents' first visit checklist with our Bengaluru lead
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Tell us which neighborhood your parents live in, any chronic prescriptions to track, and your preferred time zone slot. Guests can book directly below, or sign in to save bookings to your Family Dashboard.
                </p>
                <div className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-6">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>No credit card required for the initial 20-minute consultation</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>First visit report delivered within 48 hours of parent onboarding</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
                  {bookingRef ? (
                    <div className="py-4">
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Consultation Scheduled · Reference {bookingRef}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                        We have received your care-plan request
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        A SaathCare Bengaluru care coordinator will email calendar details to <span className="font-medium text-slate-900 dark:text-white">{email}</span> for your selected slot.
                      </p>
                      <div className="mt-6 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setBookingRef(null)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Book Another Slot
                        </button>
                        {!user && (
                          <button
                            type="button"
                            onClick={() => onNavigate('/register')}
                            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
                          >
                            Create Family Account
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleBookConsultation} className="space-y-4" noValidate>
                      {formError && (
                        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                          {formError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="con-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Your Full Name
                          </label>
                          <input
                            id="con-name"
                            type="text"
                            required
                            maxLength={100}
                            value={nriName}
                            onChange={(e) => setNriName(e.target.value)}
                            placeholder="e.g., Siddharth Kulkarni"
                            className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="con-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Email Address
                          </label>
                          <input
                            id="con-email"
                            type="email"
                            required
                            maxLength={160}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="con-country" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Where You Live Abroad
                          </label>
                          <select
                            id="con-country"
                            value={nriCountry}
                            onChange={(e) => setNriCountry(e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                          >
                            <option value="United States">United States</option>
                            <option value="United Kingdom">United Kingdom</option>
                            <option value="Canada">Canada</option>
                            <option value="United Arab Emirates">United Arab Emirates</option>
                            <option value="Australia">Australia</option>
                            <option value="Singapore">Singapore</option>
                            <option value="Germany">Germany</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="con-city" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Parents' City in India
                          </label>
                          <select
                            id="con-city"
                            value={parentCity}
                            onChange={(e) => setParentCity(e.target.value as SupportedCity)}
                            className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                          >
                            {SUPPORTED_CITIES.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label} ({c.value === 'Bengaluru' ? 'Active Hub' : 'Waitlist'})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="con-slot" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Preferred 20-Min Call Window
                        </label>
                        <select
                          id="con-slot"
                          value={preferredSlot}
                          onChange={(e) => setPreferredSlot(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="Saturday 9:30 AM IST (Evening US / Morning UAE)">Saturday 9:30 AM IST (Evening US / Morning UAE)</option>
                          <option value="Sunday 10:00 AM IST (Evening US / Morning UAE)">Sunday 10:00 AM IST (Evening US / Morning UAE)</option>
                          <option value="Weekday 7:30 PM IST (Morning US / Afternoon UK)">Weekday 7:30 PM IST (Morning US / Afternoon UK)</option>
                          <option value="Weekday 8:30 PM IST (Morning US / Afternoon UK)">Weekday 8:30 PM IST (Morning US / Afternoon UK)</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="con-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Parent Neighborhood & Key Needs (Optional)
                        </label>
                        <textarea
                          id="con-notes"
                          rows={3}
                          maxLength={500}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="e.g., Indiranagar · Monthly diabetes check-in and Manipal Hospital follow-ups"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800 transition-colors disabled:opacity-60"
                      >
                        {submitting ? 'Scheduling Consultation...' : 'Request Free 20-Min Care Consultation'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
