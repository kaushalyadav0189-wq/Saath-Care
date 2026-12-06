import React, { useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { ShieldCheck, Trash2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { updateUserProfileAndPrefs } from '../services/firestoreService';
import { parseFriendlyFirestoreError } from '../lib/firestoreErrors';
import { validatePasswordStrength } from '../lib/validation';
import { ThemePreference } from '../types/saathcare';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(
    profile?.publicProfile.displayName || user?.displayName || ''
  );
  const [nriCountry, setNriCountry] = useState(profile?.publicProfile.nriCountry || 'United States');
  const [cityAbroad, setCityAbroad] = useState(profile?.privateInfo?.cityAbroad || '');
  const [phone, setPhone] = useState(profile?.privateInfo?.phone || '');
  const [whatsappNumber, setWhatsappNumber] = useState(profile?.privateInfo?.whatsappNumber || '');
  const [saving, setSaving] = useState(false);

  const createdAtStr = profile?.publicProfile.createdAt?.toDate
    ? profile.publicProfile.createdAt.toDate().toLocaleDateString()
    : 'Recently';
  const lastLoginStr = profile?.publicProfile.lastLoginAt?.toDate
    ? profile.publicProfile.lastLoginAt.toDate().toLocaleString()
    : 'Current session';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (displayName.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      await updateUserProfileAndPrefs(user.uid, {
        displayName: displayName.trim(),
        nriCountry,
        cityAbroad,
        phone,
        whatsappNumber,
        emailReports: profile?.privateInfo?.emailReports ?? true,
        whatsappReports: profile?.privateInfo?.whatsappReports ?? true,
        emergencyAlerts: profile?.privateInfo?.emergencyAlerts ?? true,
        themePreference: profile?.privateInfo?.themePreference ?? 'light',
        email: user.email || profile?.privateInfo?.email || '',
      });
      await refreshProfile();
      showToast('Profile details saved.', 'success');
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          My Family Account Profile
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Your identity, contact details abroad, and WhatsApp preferences for visit reports.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-700 font-display text-xl font-bold text-white">
              {(displayName || 'SC').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {displayName || 'SaathCare Member'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user?.email} · {user?.emailVerified ? 'Verified Email' : 'Email Unverified'}
            </p>
            <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
              UID: {user?.uid} · Created: {createdAtStr} · Last login: {lastLoginStr}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Country Abroad
              </label>
              <select
                value={nriCountry}
                onChange={(e) => setNriCountry(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              >
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Canada">Canada</option>
                <option value="United Arab Emirates">United Arab Emirates</option>
                <option value="Australia">Australia</option>
                <option value="Singapore">Singapore</option>
                <option value="India">India</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                City Abroad
              </label>
              <input
                type="text"
                maxLength={80}
                value={cityAbroad}
                onChange={(e) => setCityAbroad(e.target.value)}
                placeholder="e.g., Seattle, WA"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Phone Number
              </label>
              <input
                type="tel"
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 425 XXX XXXX"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                WhatsApp for Reports
              </label>
              <input
                type="tel"
                maxLength={30}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+1 425 XXX XXXX"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SettingsPage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const { user, profile, theme, setTheme, changePassword, deleteAccount, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [emailReports, setEmailReports] = useState(profile?.privateInfo?.emailReports ?? true);
  const [whatsappReports, setWhatsappReports] = useState(profile?.privateInfo?.whatsappReports ?? true);
  const [emergencyAlerts, setEmergencyAlerts] = useState(profile?.privateInfo?.emergencyAlerts ?? true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Change password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  // Delete account state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmPwd, setDeleteConfirmPwd] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const hasPasswordProvider = Boolean(
    user?.providerData.some((p) => p.providerId === 'password')
  );

  const handleSavePrefs = async (nextTheme?: ThemePreference) => {
    if (!user) return;
    const chosenTheme = nextTheme || theme;
    setSavingPrefs(true);
    try {
      await updateUserProfileAndPrefs(user.uid, {
        displayName: profile?.publicProfile.displayName || user.displayName || 'SaathCare Member',
        nriCountry: profile?.publicProfile.nriCountry || '',
        phone: profile?.privateInfo?.phone || '',
        whatsappNumber: profile?.privateInfo?.whatsappNumber || '',
        cityAbroad: profile?.privateInfo?.cityAbroad || '',
        emailReports,
        whatsappReports,
        emergencyAlerts,
        themePreference: chosenTheme,
        email: user.email || profile?.privateInfo?.email || '',
      });
      await refreshProfile();
      showToast('Notification and display preferences saved.', 'success');
    } catch (err) {
      showToast(parseFriendlyFirestoreError(err), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const strengthErr = validatePasswordStrength(newPwd);
    if (strengthErr) {
      showToast(strengthErr, 'error');
      return;
    }
    if (newPwd !== confirmNewPwd) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setPwdLoading(true);
    try {
      await changePassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmNewPwd('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to change password.', 'error');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (hasPasswordProvider && !deleteConfirmPwd) {
      showToast('Please enter your current password to confirm account deletion.', 'error');
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteAccount(deleteConfirmPwd || undefined);
      showToast('Your SaathCare account has been permanently deleted.', 'info');
      onNavigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Settings & Security
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Control report delivery channels, appearance theme, password security, and account lifecycle.
        </p>
      </div>

      {/* Notification Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Notification Channels
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Email Visit Reports</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Receive full visit summaries and prescription alerts via email.</p>
            </div>
            <input
              type="checkbox"
              checked={emailReports}
              onChange={(e) => setEmailReports(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">WhatsApp Photo Updates</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Send quick photo-backed updates immediately after each check-in.</p>
            </div>
            <input
              type="checkbox"
              checked={whatsappReports}
              onChange={(e) => setWhatsappReports(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Emergency Priority Alerts</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Immediate alert notifications when an urgent hospital or prescription issue arises.</p>
            </div>
            <input
              type="checkbox"
              checked={emergencyAlerts}
              onChange={(e) => setEmergencyAlerts(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Theme:</span>
            {(['light', 'dark', 'system'] as ThemePreference[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTheme(mode);
                  handleSavePrefs(mode);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  theme === mode
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={savingPrefs}
            onClick={() => handleSavePrefs()}
            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Password Security
          </h3>
        </div>
        {hasPasswordProvider ? (
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Min 8 chars, upper, lower & number"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmNewPwd}
                onChange={(e) => setConfirmNewPwd(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={pwdLoading}
              className="rounded-lg bg-slate-900 dark:bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-teal-800 disabled:opacity-60"
            >
              {pwdLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        ) : (
          <div className="mt-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <p>
              You sign in securely using Google Authentication. Password management is handled through your Google Account.
            </p>
          </div>
        )}
      </section>

      {/* Delete Account */}
      <section className="rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6">
        <h3 className="font-display text-base font-semibold text-red-700 dark:text-red-400">
          Delete Account
        </h3>
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Permanently remove your SaathCare login credentials and private contact profile. You will be asked to re-authenticate before deletion completes.
        </p>
        <button
          type="button"
          onClick={() => setDeleteDialogOpen(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 px-4 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete My Account
        </button>
      </section>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Permanently Delete Account?"
        description="This action cannot be undone. Your user profile and login access will be removed immediately."
        confirmLabel="Delete Permanently"
        destructive
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setDeleteConfirmPwd('');
        }}
      >
        {hasPasswordProvider && (
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Confirm Current Password
            </label>
            <input
              type="password"
              value={deleteConfirmPwd}
              onChange={(e) => setDeleteConfirmPwd(e.target.value)}
              placeholder="Enter password to verify"
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:border-red-600 focus:outline-none"
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
