import React, { useState } from 'react';
import { Plus, Pencil, Trash2, MapPin, Building2, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  createParentProfile,
  deleteParentProfile,
  updateParentProfile,
} from '../services/firestoreService';
import { parseFriendlyFirestoreError } from '../lib/firestoreErrors';
import {
  ParentProfile,
  ParentRelationship,
  PLAN_CATALOG,
  PlanTier,
  SUPPORTED_CITIES,
  SupportedCity,
} from '../types/saathcare';

interface ParentsPageProps {
  parents: ParentProfile[];
  loading: boolean;
}

export function ParentsPage({ parents, loading }: ParentsPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ParentProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('68');
  const [relationship, setRelationship] = useState<ParentRelationship>('Mother');
  const [city, setCity] = useState<SupportedCity>('Bengaluru');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [conditionsInput, setConditionsInput] = useState('');
  const [preferredHospital, setPreferredHospital] = useState('');
  const [planTier, setPlanTier] = useState<PlanTier>('standard_3499');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setFullName('');
    setAge('68');
    setRelationship('Mother');
    setCity('Bengaluru');
    setNeighborhood('');
    setAddress('');
    setPhone('');
    setConditionsInput('');
    setPreferredHospital('');
    setPlanTier('standard_3499');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (p: ParentProfile) => {
    setEditingId(p.id);
    setFullName(p.fullName);
    setAge(String(p.age));
    setRelationship(p.relationship);
    setCity(p.city);
    setNeighborhood(p.neighborhood);
    setAddress(p.address);
    setPhone(p.phone);
    setConditionsInput(p.primaryConditions.join(', '));
    setPreferredHospital(p.preferredHospital || '');
    setPlanTier(p.planTier);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!user.emailVerified) {
      setFormError('Please verify your email address first before saving a parent profile.');
      return;
    }

    const numericAge = Number(age);
    if (fullName.trim().length < 2) {
      setFormError('Please enter parent full name (at least 2 characters).');
      return;
    }
    if (Number.isNaN(numericAge) || numericAge < 50 || numericAge > 115) {
      setFormError('Parent age must be between 50 and 115.');
      return;
    }
    if (neighborhood.trim().length < 2 || address.trim().length < 5) {
      setFormError('Please enter neighborhood and full street address.');
      return;
    }
    if (phone.trim().length < 6) {
      setFormError('Please enter a valid contact phone number in India.');
      return;
    }

    const conditions = conditionsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        age: numericAge,
        relationship,
        city,
        neighborhood: neighborhood.trim(),
        address: address.trim(),
        phone: phone.trim(),
        primaryConditions: conditions,
        preferredHospital: preferredHospital.trim(),
        planTier,
      };

      if (editingId) {
        await updateParentProfile(editingId, payload);
        showToast('Parent care profile updated.', 'success');
      } else {
        await createParentProfile(user.uid, payload, user.email || undefined);
        showToast('Parent care profile enrolled.', 'success');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(parseFriendlyFirestoreError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteParentProfile(deleteTarget.id);
      showToast(`Removed ${deleteTarget.fullName} from active care profiles.`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Parent Care Profiles
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage parent residences, preferred hospitals, health notes, and monthly subscription tiers.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Parent Profile
        </button>
      </div>

      {formOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {editingId ? 'Edit Parent Care Profile' : 'Enroll a Parent in India'}
          </h3>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {formError && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Parent Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Meenakshi Rao"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Age
                </label>
                <input
                  type="number"
                  min={50}
                  max={115}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Relationship
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as ParentRelationship)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Both Parents">Both Parents</option>
                  <option value="Guardian">Guardian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  City in India
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value as SupportedCity)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Neighborhood
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="e.g., Indiranagar"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Residence Address
                </label>
                <input
                  type="text"
                  required
                  maxLength={250}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Flat No, Street, Pin Code"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Parent Phone Number
                </label>
                <input
                  type="tel"
                  required
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 XXXXX"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Preferred Hospital / Clinic
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={preferredHospital}
                  onChange={(e) => setPreferredHospital(e.target.value)}
                  placeholder="e.g., Manipal Hospital Old Airport Rd"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Health Conditions (comma-separated, max 10)
                </label>
                <input
                  type="text"
                  value={conditionsInput}
                  onChange={(e) => setConditionsInput(e.target.value)}
                  placeholder="e.g., Hypertension, Type 2 Diabetes"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Monthly Care Subscription Plan
              </label>
              <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                {(Object.keys(PLAN_CATALOG) as PlanTier[]).map((tierKey) => {
                  const plan = PLAN_CATALOG[tierKey];
                  const selected = planTier === tierKey;
                  return (
                    <button
                      key={tierKey}
                      type="button"
                      onClick={() => setPlanTier(tierKey)}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-teal-700 bg-teal-50/50 dark:bg-teal-950/40 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{plan.name}</p>
                      <p className="mt-1 font-mono text-xs text-teal-700 dark:text-teal-400">
                        ₹{plan.inrMonthly.toLocaleString('en-IN')} / mo (~USD {plan.usdApprox})
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{plan.visitsPerMonth}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Enroll Parent'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : parents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No parent profiles enrolled yet</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click "Add Parent Profile" above to register your parents in Bengaluru or another metro hub.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {parents.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{p.relationship}</span>
                      <span aria-hidden="true">·</span>
                      <span>Age {p.age}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-medium text-teal-700 dark:text-teal-400">
                        {p.careStatus}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {p.fullName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      aria-label={`Edit ${p.fullName}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600"
                      aria-label={`Delete ${p.fullName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span>
                      {p.neighborhood}, {p.city} — {p.address}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="font-mono">{p.phone}</span>
                  </div>
                  {p.preferredHospital && (
                    <div className="flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>Preferred Hospital: {p.preferredHospital}</span>
                    </div>
                  )}
                </div>

                {p.primaryConditions.length > 0 && (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Conditions: {p.primaryConditions.join(' · ')}
                  </p>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {PLAN_CATALOG[p.planTier].name}
                </span>
                <span className="font-mono text-slate-600 dark:text-slate-400">
                  ₹{PLAN_CATALOG[p.planTier].inrMonthly.toLocaleString('en-IN')}/mo
                </span>
              </div>
              {p.assignedPartnerName && (
                <p className="mt-2 text-xs text-teal-700 dark:text-teal-400">
                  Assigned Care Partner: {p.assignedPartnerName}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Parent Profile?"
        description={`Are you sure you want to remove ${deleteTarget?.fullName || 'this parent profile'}? Existing visit reports stay archived, but future scheduled visits will stop.`}
        confirmLabel="Remove Profile"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
