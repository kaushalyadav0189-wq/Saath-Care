import React, { useState } from 'react';
import { Star, Plus, XCircle, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EditorialImage } from '../components/EditorialImage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  cancelCareRequest,
  createCareRequest,
  rateVisitReport,
} from '../services/firestoreService';
import { parseFriendlyFirestoreError } from '../lib/firestoreErrors';
import {
  CareRequest,
  CareRequestType,
  CareRequestUrgency,
  Consultation,
  ParentProfile,
  VisitReport,
} from '../types/saathcare';

interface VisitReportsPageProps {
  reports: VisitReport[];
  loading: boolean;
}

export function VisitReportsPage({ reports, loading }: VisitReportsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [filterType, setFilterType] = useState<'all' | VisitReport['visitType']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingTarget, setRatingTarget] = useState<VisitReport | null>(null);
  const [familyScore, setFamilyScore] = useState(5);
  const [parentScore, setParentScore] = useState(5);
  const [savingRating, setSavingRating] = useState(false);

  const filtered = reports.filter((r) => {
    const matchesType = filterType === 'all' || r.visitType === filterType;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.parentName.toLowerCase().includes(q) ||
      r.partnerName.toLowerCase().includes(q) ||
      r.summaryNotes.toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  const handleSaveRating = async () => {
    if (!ratingTarget || !user?.emailVerified) {
      showToast('Please verify your email address before rating visit reports.', 'error');
      return;
    }
    setSavingRating(true);
    try {
      await rateVisitReport(ratingTarget.id, familyScore, parentScore);
      showToast('Thank you! Both family and parent ratings recorded.', 'success');
      setRatingTarget(null);
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setSavingRating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Photo-Backed Visit Reports
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every partner visit includes vitals checks, prescription verification, and two-sided quality ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports..."
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-xs focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['all', 'monthly_checkin', 'doctor_escort', 'medicine_drop'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterType === t
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t === 'all' ? 'All' : t.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No visit reports match your filter</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Completed home visits and doctor escorts appear here with photo evidence.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((rep) => (
            <article
              key={rep.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-4 min-h-[200px] border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
                <EditorialImage
                  src={rep.photoUrl}
                  alt={`Visit report photo for ${rep.parentName}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-8 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{rep.visitDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{rep.visitType.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>Partner: {rep.partnerName}</span>
                    </div>
                    <span className="text-xs font-medium text-teal-700 dark:text-teal-400 capitalize">
                      {rep.status}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {rep.parentName}
                  </h3>

                  {rep.vitalsSummary && (
                    <p className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-lg px-3 py-2">
                      {rep.vitalsSummary}
                    </p>
                  )}

                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rep.summaryNotes}
                  </p>

                  {rep.rxIssueCaught && (
                    <div className="mt-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200">
                      <span className="font-semibold">Prescription Audit Catch:</span> {rep.rxIssueCaught}
                    </div>
                  )}
                </div>

                <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                  {rep.status === 'reviewed' ? (
                    <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 font-mono">
                      <span>Family Rating: {rep.familyRating || 5}/5</span>
                      <span>Parent Rating: {rep.parentRating || 5}/5</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      How was this visit for your parent and your family?
                    </span>
                  )}

                  {rep.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRatingTarget(rep);
                        setFamilyScore(5);
                        setParentScore(5);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Rate This Visit
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(ratingTarget)}
        title="Rate Visit Quality"
        description="SaathCare tracks ratings from both the NRI family and the parent in India (pilot benchmark: 4.0+ / 5)."
        confirmLabel="Submit Ratings"
        loading={savingRating}
        onConfirm={handleSaveRating}
        onCancel={() => setRatingTarget(null)}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Your Peace-of-Mind Rating ({familyScore} / 5)
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={familyScore}
              onChange={(e) => setFamilyScore(Number(e.target.value))}
              className="mt-1.5 w-full accent-teal-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Parent Comfort & Satisfaction ({parentScore} / 5)
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={parentScore}
              onChange={(e) => setParentScore(Number(e.target.value))}
              className="mt-1.5 w-full accent-teal-700"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}

interface CareRequestsPageProps {
  parents: ParentProfile[];
  requests: CareRequest[];
  consultations: Consultation[];
  loading: boolean;
  onNavigate: (route: string) => void;
}

export function CareRequestsPage({
  parents,
  requests,
  consultations,
  loading,
  onNavigate,
}: CareRequestsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [parentId, setParentId] = useState(parents[0]?.id || '');
  const [type, setType] = useState<CareRequestType>('doctor_escort');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [urgency, setUrgency] = useState<CareRequestUrgency>('routine');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<CareRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const effectiveParentId = parentId || parents[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!user.emailVerified) {
      setFormError('Please verify your email address before creating a care request.');
      return;
    }
    const chosenParent = parents.find((p) => p.id === effectiveParentId);
    if (!chosenParent) {
      setFormError('Please enroll a parent profile first.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Please enter a short request title.');
      return;
    }
    if (description.trim().length < 5) {
      setFormError('Please describe the appointment, prescription, or errand details.');
      return;
    }

    setSubmitting(true);
    try {
      await createCareRequest(
        user.uid,
        {
          parentId: chosenParent.id,
          parentName: chosenParent.fullName,
          type,
          title: title.trim(),
          description: description.trim(),
          scheduledDate,
          urgency,
        },
        user.email || undefined
      );
      showToast('Care request dispatched to Bengaluru coordination desk.', 'success');
      setTitle('');
      setDescription('');
      setFormOpen(false);
    } catch (err) {
      setFormError(parseFriendlyFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelCareRequest(cancelTarget.id);
      showToast('Care request cancelled.', 'info');
      setCancelTarget(null);
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Care Requests & Appointments
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Schedule doctor appointment escorts, partner pharmacy refills, errands, or emergency coordination.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (parents.length === 0) {
              showToast('Add a parent profile first before creating a request.', 'info');
              onNavigate('/parents');
              return;
            }
            setFormOpen((p) => !p);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Care Request
        </button>
      </div>

      {formOpen && parents.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Submit On-Ground Request
          </h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            {formError && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Parent
                </label>
                <select
                  value={effectiveParentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Service Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as CareRequestType)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  <option value="doctor_escort">Doctor Appointment Escort</option>
                  <option value="medicine_delivery">Medicine Delivery (Partner Pharmacy)</option>
                  <option value="routine_errand">Routine Errand / Bank / Utility</option>
                  <option value="emergency_coordination">Emergency Coordination</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Urgency
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as CareRequestUrgency)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  <option value="routine">Routine</option>
                  <option value="priority">Priority (48h)</option>
                  <option value="urgent">Urgent / Same-Day</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Request Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Cardiology OPD escort at Manipal Hospital"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target Date
                </label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Instructions & Details
              </label>
              <textarea
                rows={3}
                required
                maxLength={800}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include doctor name, clinic gate, prescription list, or any special mobility notes."
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No care requests logged yet</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Use "New Care Request" to coordinate doctor escorts, prescription refills, or errands.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Request</th>
                <th className="px-5 py-3.5 font-medium">Parent</th>
                <th className="px-5 py-3.5 font-medium">Type</th>
                <th className="px-5 py-3.5 font-medium">Target Date</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900 dark:text-white">{req.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{req.description}</p>
                    {req.partnerNotes && (
                      <p className="mt-1 text-xs text-teal-700 dark:text-teal-400">Partner: {req.partnerNotes}</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">{req.parentName}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400 capitalize whitespace-nowrap">
                    {req.type.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {req.scheduledDate}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium capitalize whitespace-nowrap text-teal-700 dark:text-teal-400">
                    {req.status.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    {['requested', 'assigned', 'in_progress'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(req)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {consultations.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Your Scheduled Care Consultations
          </h3>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {consultations.map((c) => (
              <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-medium text-slate-900 dark:text-white">{c.parentCity}</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="text-slate-600 dark:text-slate-300">{c.preferredSlot}</span>
                </div>
                <span className="capitalize font-medium text-teal-700 dark:text-teal-400">{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Care Request?"
        description={`Cancel "${cancelTarget?.title || ''}"? Our Bengaluru care desk will stop scheduling for this item.`}
        confirmLabel="Cancel Request"
        destructive
        loading={cancelling}
        onConfirm={handleCancelRequest}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
