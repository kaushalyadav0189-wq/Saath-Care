import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  adminFetchOverview,
  AdminOverviewData,
  adminPublishVisitReport,
  adminUpdateCareRequestStatus,
  adminUpdateParentAssignment,
  adminUpdateUserAccount,
  uploadVisitPhoto,
} from '../services/firestoreService';
import { parseFriendlyFirestoreError } from '../lib/firestoreErrors';
import { isSafeImageUrl, validateUploadFile } from '../lib/validation';
import {
  CareRequestStatus,
  PLAN_CATALOG,
  VisitType,
} from '../types/saathcare';

export function AdminPanelPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'operations' | 'users' | 'publish' | 'logs'>('operations');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Publish Visit Report form
  const [selectedParentId, setSelectedParentId] = useState('');
  const [partnerName, setPartnerName] = useState('Ananya Hegde');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [visitType, setVisitType] = useState<VisitType>('monthly_checkin');
  const [vitalsSummary, setVitalsSummary] = useState('');
  const [prescriptionsChecked, setPrescriptionsChecked] = useState(true);
  const [rxIssueCaught, setRxIssueCaught] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('/src/assets/images/care_partner_visit_1796571837301.jpg');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const overview = await adminFetchOverview();
      setData(overview);
      if (overview.parents.length > 0 && !selectedParentId) {
        setSelectedParentId(overview.parents[0].id);
      }
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, selectedParentId, showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-8 text-center max-w-lg mx-auto">
        <ShieldAlert className="w-8 h-8 text-red-600 mx-auto" />
        <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
          Administrator Access Required
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Your current account does not hold verified administrator permissions for the SaathCare Operations Console.
        </p>
      </div>
    );
  }

  const activeParents = data?.parents.filter((p) => p.careStatus === 'active').length || 0;
  const estimatedMrr =
    data?.parents.reduce(
      (sum, p) => (p.careStatus !== 'paused' ? sum + PLAN_CATALOG[p.planTier].inrMonthly : sum),
      0
    ) || 0;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const validationErr = validateUploadFile(file);
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await uploadVisitPhoto(user.uid, file);
      setPhotoUrl(uploadedUrl);
      showToast('Visit photo uploaded to Firebase Storage.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Storage upload failed. Ensure Firebase Storage is enabled or paste a valid HTTPS image URL.',
        'error'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePublishReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !data) return;
    const parent = data.parents.find((p) => p.id === selectedParentId);
    if (!parent) {
      showToast('Select an enrolled parent first.', 'error');
      return;
    }
    if (!isSafeImageUrl(photoUrl)) {
      showToast('Photo URL must be a valid https:// URL or bundled asset path.', 'error');
      return;
    }
    if (summaryNotes.trim().length < 5) {
      showToast('Please enter summary visit notes.', 'error');
      return;
    }

    setPublishing(true);
    try {
      await adminPublishVisitReport(
        {
          ownerId: parent.ownerId,
          parentId: parent.id,
          parentName: parent.fullName,
          partnerName: partnerName.trim(),
          visitDate,
          visitType,
          vitalsSummary: vitalsSummary.trim(),
          prescriptionsChecked,
          rxIssueCaught: rxIssueCaught.trim(),
          summaryNotes: summaryNotes.trim(),
          photoUrl: photoUrl.trim(),
        },
        user.uid,
        user.email || undefined
      );
      showToast('Photo-backed visit report published and family notified.', 'success');
      setVitalsSummary('');
      setRxIssueCaught('');
      setSummaryNotes('');
      await loadOverview();
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            SaathCare Admin & Operations Console
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage registered NRI accounts, parent partner assignments, service requests, and visit report publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Registered Accounts</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data?.users.length ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active / Total Parents</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {activeParents} / {data?.parents.length ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Recurring Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-teal-700 dark:text-teal-400 tabular-nums">
            ₹{estimatedMrr.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Visit Reports / Requests</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data?.visitReports.length ?? 0} / {data?.careRequests.length ?? 0}
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
        {(
          [
            ['operations', 'Care Operations'],
            ['users', 'User Management'],
            ['publish', 'Publish Visit Report'],
            ['logs', 'Activity Monitor'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === key
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : tab === 'operations' ? (
        <div className="space-y-6">
          {/* Parent Partner Assignments */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Enrolled Parents & Care Partner Assignments
              </h3>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Parent</th>
                  <th className="px-5 py-3 font-medium">City / Neighborhood</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data?.parents.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{p.fullName}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {p.neighborhood}, {p.city}
                    </td>
                    <td className="px-5 py-3 font-mono">{PLAN_CATALOG[p.planTier].name}</td>
                    <td className="px-5 py-3 capitalize font-medium text-teal-700 dark:text-teal-400">
                      {p.careStatus}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={async () => {
                          if (!user) return;
                          setBusyId(p.id);
                          try {
                            const nextStatus = p.careStatus === 'active' ? 'paused' : 'active';
                            await adminUpdateParentAssignment(
                              p.id,
                              {
                                careStatus: nextStatus,
                                assignedPartnerName: p.assignedPartnerName || 'Ananya Hegde (Bengaluru Partner)',
                              },
                              user.uid,
                              user.email || undefined
                            );
                            showToast(`Updated ${p.fullName} to ${nextStatus}.`, 'success');
                            await loadOverview();
                          } catch (err) {
                            showToast(parseFriendlyFirestoreError(err), 'error');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {p.careStatus === 'active' ? 'Pause Care' : 'Activate & Assign'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Care Requests Queue */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Care Request Dispatch Queue
              </h3>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Title</th>
                  <th className="px-5 py-3 font-medium">Parent</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Advance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data?.careRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{req.title}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{req.parentName}</td>
                    <td className="px-5 py-3 font-mono">{req.scheduledDate}</td>
                    <td className="px-5 py-3 capitalize font-medium text-teal-700 dark:text-teal-400">
                      {req.status.replace('_', ' ')}
                    </td>
                    <td className="px-5 py-3 flex items-center gap-2">
                      {(['assigned', 'in_progress', 'completed'] as CareRequestStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busyId === req.id || req.status === st}
                          onClick={async () => {
                            if (!user) return;
                            setBusyId(req.id);
                            try {
                              await adminUpdateCareRequestStatus(
                                req,
                                st,
                                `Coordinator marked ${st.replace('_', ' ')}`,
                                user.uid,
                                user.email || undefined
                              );
                              showToast(`Request marked ${st.replace('_', ' ')}.`, 'success');
                              await loadOverview();
                            } catch (err) {
                              showToast(parseFriendlyFirestoreError(err), 'error');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded border border-slate-200 dark:border-slate-700 px-2 py-1 capitalize hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'users' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Country</th>
                <th className="px-5 py-3.5 font-medium">Role</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.users.map((u) => (
                <tr key={u.uid}>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900 dark:text-white">{u.displayName}</p>
                    <p className="font-mono text-[11px] text-slate-400">{u.uid}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{u.nriCountry || '—'}</td>
                  <td className="px-5 py-3.5 capitalize font-medium">{u.role}</td>
                  <td className="px-5 py-3.5 capitalize">
                    <span
                      className={
                        u.accountStatus === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-red-600 font-medium'
                      }
                    >
                      {u.accountStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                    {u.uid !== user?.uid && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={async () => {
                            setBusyId(u.uid);
                            try {
                              const next = u.accountStatus === 'active' ? 'deactivated' : 'active';
                              await adminUpdateUserAccount(
                                u.uid,
                                { accountStatus: next },
                                user?.email || undefined,
                                user?.uid
                              );
                              showToast(`Account ${next}.`, 'info');
                              await loadOverview();
                            } catch (err) {
                              showToast(parseFriendlyFirestoreError(err), 'error');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {u.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={async () => {
                            setBusyId(u.uid);
                            try {
                              const nextRole = u.role === 'admin' ? 'user' : 'admin';
                              await adminUpdateUserAccount(
                                u.uid,
                                { role: nextRole },
                                user?.email || undefined,
                                user?.uid
                              );
                              showToast(`Role updated to ${nextRole}.`, 'success');
                              await loadOverview();
                            } catch (err) {
                              showToast(parseFriendlyFirestoreError(err), 'error');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'publish' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 max-w-2xl">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Publish Photo-Backed Visit Report
          </h3>
          <form onSubmit={handlePublishReport} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Enrolled Parent
                </label>
                <select
                  value={selectedParentId}
                  onChange={(e) => setSelectedParentId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {data?.parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Care Partner Name
                </label>
                <input
                  type="text"
                  required
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Visit Date
                </label>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Visit Type
                </label>
                <select
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value as VisitType)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="monthly_checkin">Monthly Check-In</option>
                  <option value="doctor_escort">Doctor Escort</option>
                  <option value="medicine_drop">Medicine Drop</option>
                  <option value="errand">Routine Errand</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Vitals & Observation Summary
              </label>
              <input
                type="text"
                maxLength={200}
                value={vitalsSummary}
                onChange={(e) => setVitalsSummary(e.target.value)}
                placeholder="e.g., BP 126/78 mmHg · Sugar 114 mg/dL · Good appetite"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Prescription Catch / Follow-up (if any)
              </label>
              <input
                type="text"
                maxLength={240}
                value={rxIssueCaught}
                onChange={(e) => setRxIssueCaught(e.target.value)}
                placeholder="e.g., Noted Amlodipine refill due in 4 days; ordered 30-day strip"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Visit Photo (Upload JPEG/PNG/WebP ≤ 5MB or URL)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Visit Notes
              </label>
              <textarea
                rows={4}
                required
                maxLength={1200}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Detailed observations from the visit..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={prescriptionsChecked}
                onChange={(e) => setPrescriptionsChecked(e.target.checked)}
                className="rounded border-slate-300 text-teal-700"
              />
              <span>Completed physical pill-box & prescription expiry audit</span>
            </label>

            <button
              type="submit"
              disabled={publishing}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {publishing ? 'Publishing Report...' : 'Publish Report & Notify Family'}
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Action</th>
                <th className="px-5 py-3.5 font-medium">Actor</th>
                <th className="px-5 py-3.5 font-medium">Target</th>
                <th className="px-5 py-3.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.activityLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3 font-mono font-medium text-slate-900 dark:text-white">{log.action}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{log.actorEmail || log.actorUid}</td>
                  <td className="px-5 py-3 font-mono text-slate-500 dark:text-slate-400">
                    {log.targetType} {log.targetId ? `· ${log.targetId}` : ''}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{log.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
