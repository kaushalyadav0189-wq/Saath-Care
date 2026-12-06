import { useState } from 'react';
import {
  Users,
  ClipboardCheck,
  CalendarPlus,
  PhoneCall,
  ArrowRight,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EditorialImage } from '../components/EditorialImage';
import { seedStarterPilotData } from '../services/firestoreService';
import { parseFriendlyFirestoreError } from '../lib/firestoreErrors';
import {
  CareRequest,
  Consultation,
  ParentProfile,
  PLAN_CATALOG,
  VisitReport,
} from '../types/saathcare';

interface DashboardOverviewProps {
  parents: ParentProfile[];
  reports: VisitReport[];
  requests: CareRequest[];
  consultations: Consultation[];
  loading: boolean;
  onNavigate: (route: string) => void;
}

export function DashboardOverview({
  parents,
  reports,
  requests,
  consultations,
  loading,
  onNavigate,
}: DashboardOverviewProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [seeding, setSeeding] = useState(false);

  const displayName = profile?.publicProfile.displayName || user?.displayName || 'Family Member';
  const openRequests = requests.filter((r) => !['completed', 'cancelled'].includes(r.status));
  const lastLoginText = profile?.publicProfile.lastLoginAt?.toDate
    ? profile.publicProfile.lastLoginAt.toDate().toLocaleString()
    : 'Active session';

  const handleLoadPilot = async () => {
    if (!user) return;
    if (!user.emailVerified) {
      showToast('Please verify your email address first before loading pilot care records.', 'error');
      return;
    }
    setSeeding(true);
    try {
      await seedStarterPilotData(user.uid, user.email || undefined);
      showToast('Bengaluru pilot care loop created in Firestore.', 'success');
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-label="Loading dashboard">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Account Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 font-display text-base font-bold text-white">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Welcome back, {displayName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {profile?.publicProfile.nriCountry || 'NRI Family'} · Last login: {lastLoginText}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/parents')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Parent Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/requests')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            New Care Request
          </button>
        </div>
      </div>

      {/* 4-Column Tabular KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Enrolled Parents</span>
            <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {parents.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Photo Visit Reports</span>
            <ClipboardCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {reports.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Open Care Requests</span>
            <CalendarPlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {openRequests.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Consultations</span>
            <PhoneCall className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {consultations.length}
          </p>
        </div>
      </div>

      {/* Empty State vs Populated Content */}
      {parents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Enroll your parents to start monthly on-ground care
          </h3>
          <p className="mt-2 max-w-lg mx-auto text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Create a parent care profile with their Bengaluru neighborhood, preferred hospital, and monthly visit plan—or load a sample Bengaluru pilot scenario to preview visit reports and doctor escort workflows.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/parents')}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              <Plus className="w-4 h-4" />
              Add First Parent Profile
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleLoadPilot}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              {seeding ? 'Loading Pilot Scenario...' : 'Load Sample Bengaluru Pilot'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Visit Reports */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Latest Photo-Backed Visit Reports
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('/reports')}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {reports.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No visit reports published yet. Once your care partner completes their first check-in, the photo report appears here.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {reports.slice(0, 3).map((rep) => (
                  <div key={rep.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-28 h-24 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shrink-0">
                      <EditorialImage
                        src={rep.photoUrl}
                        alt={`Visit photo for ${rep.parentName}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{rep.visitDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rep.partnerName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rep.status === 'reviewed' ? `Rated ${rep.familyRating || 5}/5` : 'Awaiting Rating'}</span>
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {rep.parentName}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {rep.summaryNotes}
                      </p>
                      {rep.rxIssueCaught && (
                        <p className="mt-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                          Rx Catch: {rep.rxIssueCaught}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Enrolled Parents & Open Requests */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Enrolled Parents
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/parents')}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Manage
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {parents.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-1">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{p.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {p.neighborhood}, {p.city} · {PLAN_CATALOG[p.planTier].name}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-teal-700 dark:text-teal-400 capitalize shrink-0">
                      {p.careStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Active Care Requests
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/requests')}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  View All
                </button>
              </div>
              {openRequests.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                  No open requests right now. Schedule a doctor escort, pharmacy refill, or errand anytime.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {openRequests.slice(0, 4).map((req) => (
                    <div key={req.id} className="flex items-start justify-between gap-3 py-1">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{req.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {req.parentName} · <span className="font-mono">{req.scheduledDate}</span>
                        </p>
                      </div>
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-400 capitalize shrink-0">
                        {req.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
