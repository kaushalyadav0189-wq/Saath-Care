import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  CalendarPlus,
  UserCircle,
  Settings,
  ShieldAlert,
  HelpCircle,
  LogOut,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  CheckCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { NotificationItem } from '../types/saathcare';
import { markAllNotificationsRead, markNotificationRead } from '../services/firestoreService';

interface DashboardShellProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  title: string;
  notifications: NotificationItem[];
  children: React.ReactNode;
}

export function DashboardShell({
  currentRoute,
  onNavigate,
  title,
  notifications,
  children,
}: DashboardShellProps) {
  const {
    user,
    profile,
    isAdmin,
    theme,
    setTheme,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuth();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayName = profile?.publicProfile.displayName || user?.displayName || 'Family Member';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { route: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { route: '/parents', label: 'Parent Profiles', icon: Users },
    { route: '/reports', label: 'Visit Reports', icon: ClipboardCheck },
    { route: '/requests', label: 'Care Requests', icon: CalendarPlus },
    { route: '/profile', label: 'My Profile', icon: UserCircle },
    { route: '/settings', label: 'Settings', icon: Settings },
    ...(isAdmin ? [{ route: '/admin', label: 'Admin Console', icon: ShieldAlert }] : []),
    { route: '/support', label: 'Help & Support', icon: HelpCircle },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      showToast('You have been signed out.', 'info');
      onNavigate('/');
    } catch {
      showToast('Failed to sign out.', 'error');
    }
  };

  const handleResendVerification = async () => {
    setVerifying(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email sent. Check your inbox.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send verification email.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckVerification = async () => {
    setVerifying(true);
    try {
      const ok = await refreshVerificationStatus();
      if (ok) {
        showToast('Email verified! Full access unlocked.', 'success');
      } else {
        showToast('Email is not verified yet. Please click the link in your inbox.', 'info');
      }
    } catch {
      showToast('Could not refresh verification status.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
            >
              SaathCare
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    onNavigate(item.route);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-3">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-semibold text-white">
                {initials || 'SC'}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{displayName}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {isAdmin ? 'Administrator' : 'NRI Family Member'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400 dark:text-slate-500">SaathCare</span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
                <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* In-app Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Toggle notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 font-mono text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        Notifications ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllNotificationsRead(notifications).catch(console.error)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.read) markNotificationRead(n.id).catch(console.error);
                            }}
                            className={`block w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                              !n.read ? 'bg-teal-50/40 dark:bg-teal-950/20' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {n.title}
                              </span>
                              {!n.read && (
                                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {user && !user.emailVerified && (
            <div className="border-t border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  Verify your email (<span className="font-semibold">{user.email}</span>) to enroll parents and submit care requests.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleResendVerification}
                  className="rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-800"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleCheckVerification}
                  className="rounded-md bg-amber-800 px-2.5 py-1 font-medium text-white hover:bg-amber-900"
                >
                  I Have Verified
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
