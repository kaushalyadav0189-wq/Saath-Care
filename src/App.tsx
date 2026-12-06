import { useEffect, useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { AuthPages } from './pages/AuthPages';
import {
  NotFoundPage,
  PrivacyPolicyPage,
  SupportPage,
  TermsPage,
} from './pages/SupportAndLegalPages';
import { DashboardShell } from './components/DashboardShell';
import { DashboardOverview } from './pages/DashboardOverview';
import { ParentsPage } from './pages/ParentsPage';
import { CareRequestsPage, VisitReportsPage } from './pages/VisitReportsAndRequests';
import { ProfilePage, SettingsPage } from './pages/ProfileAndSettingsPages';
import { AdminPanelPage } from './pages/AdminPanelPage';
import {
  subscribeCareRequests,
  subscribeConsultations,
  subscribeNotifications,
  subscribeParents,
  subscribeVisitReports,
} from './services/firestoreService';
import {
  CareRequest,
  Consultation,
  NotificationItem,
  ParentProfile,
  VisitReport,
} from './types/saathcare';

const PROTECTED_ROUTES = new Set([
  '/dashboard',
  '/parents',
  '/reports',
  '/requests',
  '/profile',
  '/settings',
  '/admin',
]);

function normalizePath(raw: string): string {
  const clean = raw.split('?')[0].replace(/\/+$/, '') || '/';
  return clean;
}

function AppRouter() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<string>(() => normalizePath(window.location.pathname));

  const [parents, setParents] = useState<ParentProfile[]>([]);
  const [reports, setReports] = useState<VisitReport[]>([]);
  const [requests, setRequests] = useState<CareRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const navigate = useCallback((nextRoute: string) => {
    const clean = normalizePath(nextRoute);
    if (clean !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', clean);
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Auth-gated Firestore real-time subscriptions
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setParents([]);
      setReports([]);
      setRequests([]);
      setNotifications([]);
      setConsultations([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let initialLoaded = 0;
    const markLoaded = () => {
      initialLoaded += 1;
      if (initialLoaded >= 4) setDataLoading(false);
    };

    const unsubParents = subscribeParents(
      user.uid,
      (items) => {
        setParents(items);
        markLoaded();
      },
      (err) => {
        console.error('Parents listener error:', err);
        setDataLoading(false);
      }
    );

    const unsubReports = subscribeVisitReports(
      user.uid,
      (items) => {
        setReports(items);
        markLoaded();
      },
      (err) => {
        console.error('Reports listener error:', err);
        setDataLoading(false);
      }
    );

    const unsubRequests = subscribeCareRequests(
      user.uid,
      (items) => {
        setRequests(items);
        markLoaded();
      },
      (err) => {
        console.error('Requests listener error:', err);
        setDataLoading(false);
      }
    );

    const unsubNotifications = subscribeNotifications(
      user.uid,
      (items) => {
        setNotifications(items);
        markLoaded();
      },
      (err) => {
        console.error('Notifications listener error:', err);
        setDataLoading(false);
      }
    );

    const unsubConsultations = subscribeConsultations(
      user.uid,
      (items) => {
        setConsultations(items);
      },
      (err) => {
        console.error('Consultations listener error:', err);
      }
    );

    return () => {
      unsubParents();
      unsubReports();
      unsubRequests();
      unsubNotifications();
      unsubConsultations();
    };
  }, [authReady, user]);

  // Wait for initial Firebase Auth state before resolving protected routes
  if (!authReady && PROTECTED_ROUTES.has(route)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Verifying family session...</p>
        </div>
      </div>
    );
  }

  // Protected route enforcement
  if (PROTECTED_ROUTES.has(route) && !user) {
    return <AuthPages mode="login" onNavigate={navigate} />;
  }

  // Redirect authenticated users out of login/register
  if ((route === '/login' || route === '/register') && user) {
    return (
      <DashboardShell
        currentRoute="/dashboard"
        onNavigate={navigate}
        title="Family Dashboard"
        notifications={notifications}
      >
        <DashboardOverview
          parents={parents}
          reports={reports}
          requests={requests}
          consultations={consultations}
          loading={dataLoading}
          onNavigate={navigate}
        />
      </DashboardShell>
    );
  }

  // Public routes
  if (route === '/') return <LandingPage onNavigate={navigate} />;
  if (route === '/login') return <AuthPages mode="login" onNavigate={navigate} />;
  if (route === '/register') return <AuthPages mode="register" onNavigate={navigate} />;
  if (route === '/forgot-password') return <AuthPages mode="forgot-password" onNavigate={navigate} />;
  if (route === '/support') return <SupportPage onNavigate={navigate} />;
  if (route === '/privacy') return <PrivacyPolicyPage onNavigate={navigate} />;
  if (route === '/terms') return <TermsPage onNavigate={navigate} />;

  // Protected Workspace routes
  if (route === '/dashboard') {
    return (
      <DashboardShell
        currentRoute="/dashboard"
        onNavigate={navigate}
        title="Family Dashboard"
        notifications={notifications}
      >
        <DashboardOverview
          parents={parents}
          reports={reports}
          requests={requests}
          consultations={consultations}
          loading={dataLoading}
          onNavigate={navigate}
        />
      </DashboardShell>
    );
  }

  if (route === '/parents') {
    return (
      <DashboardShell
        currentRoute="/parents"
        onNavigate={navigate}
        title="Parent Profiles"
        notifications={notifications}
      >
        <ParentsPage parents={parents} loading={dataLoading} />
      </DashboardShell>
    );
  }

  if (route === '/reports') {
    return (
      <DashboardShell
        currentRoute="/reports"
        onNavigate={navigate}
        title="Visit Reports"
        notifications={notifications}
      >
        <VisitReportsPage reports={reports} loading={dataLoading} />
      </DashboardShell>
    );
  }

  if (route === '/requests') {
    return (
      <DashboardShell
        currentRoute="/requests"
        onNavigate={navigate}
        title="Care Requests"
        notifications={notifications}
      >
        <CareRequestsPage
          parents={parents}
          requests={requests}
          consultations={consultations}
          loading={dataLoading}
          onNavigate={navigate}
        />
      </DashboardShell>
    );
  }

  if (route === '/profile') {
    return (
      <DashboardShell
        currentRoute="/profile"
        onNavigate={navigate}
        title="My Profile"
        notifications={notifications}
      >
        <ProfilePage />
      </DashboardShell>
    );
  }

  if (route === '/settings') {
    return (
      <DashboardShell
        currentRoute="/settings"
        onNavigate={navigate}
        title="Settings & Security"
        notifications={notifications}
      >
        <SettingsPage onNavigate={navigate} />
      </DashboardShell>
    );
  }

  if (route === '/admin') {
    return (
      <DashboardShell
        currentRoute="/admin"
        onNavigate={navigate}
        title="Admin Console"
        notifications={notifications}
      >
        <AdminPanelPage />
      </DashboardShell>
    );
  }

  return <NotFoundPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
