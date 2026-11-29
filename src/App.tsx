import {useCallback, useEffect, useState} from 'react';
import {KWARA_MAP_WATERMARK_URL} from './data/kwaraConfig';
import {readStore} from './services/apiClient';
import {getSession, setSession} from './services/authService';
import {listAds} from './services/adsService';
import {
  listGroups,
  listMembers,
  listPositions,
  listTransfers,
} from './services/memberService';
import type {
  AdItem,
  AuthSession,
  Member,
  OfficialAnnouncement,
  RouteView,
  SupportGroup,
  TransferAuditEntry,
} from './types';
import {Navigation} from './components/Navigation';
import {Footer} from './components/Footer';
import {OfflineIndicator} from './components/OfflineIndicator';
import {ToastContainer, type ToastMessage} from './components/Toast';
import {OnboardingShell} from './components/OnboardingShell';
import {SplashScreen} from './components/SplashScreen';
import {GetStartedModal} from './components/GetStartedModal';
import {LandingPage} from './pages/LandingPage';
import {LeadershipPage} from './pages/LeadershipPage';
import {GovernorWorksPage} from './pages/GovernorWorksPage';
import {StructurePage} from './pages/StructurePage';
import {RegisterPage} from './pages/RegisterPage';
import {LoginPage} from './pages/LoginPage';
import {MemberDashboard} from './pages/MemberDashboard';
import {CoordinatorDashboard} from './pages/CoordinatorDashboard';
import {AdminDashboard} from './pages/AdminDashboard';
import {AboutPage} from './pages/AboutPage';
import {ContactPage} from './pages/ContactPage';
import {PrivacyPage} from './pages/PrivacyPage';

const VALID_ROUTES: RouteView[] = [
  'home',
  'onboarding',
  'leadership',
  'governor-works',
  'register',
  'structure',
  'login',
  'member',
  'coordinator',
  'admin',
  'about',
  'contact',
  'privacy',
];

const ONBOARDING_SEEN_KEY = 'sgm_onboarding_seen_v1';
const THEME_STORAGE_KEY = 'sgm_theme_v1';

interface NavigateOptions {
  lgaId?: string;
  regMode?: 'referral' | 'search' | 'leader';
  referralCode?: string;
}

function parseLocationState(): {
  route: RouteView;
  referralCode?: string;
} {
  const rawHash = window.location.hash.replace(/^#/, '');
  const [hashPath, hashQuery = ''] = rawHash.split('?');
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(hashQuery);

  const refFromUrl =
    searchParams.get('ref')?.trim().toUpperCase() ||
    hashParams.get('ref')?.trim().toUpperCase() ||
    undefined;

  const candidateRoute = hashPath as RouteView;
  if (refFromUrl) {
    return {
      route: VALID_ROUTES.includes(candidateRoute) ? candidateRoute : 'register',
      referralCode: refFromUrl,
    };
  }

  return {
    route: VALID_ROUTES.includes(candidateRoute) ? candidateRoute : 'home',
  };
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'light';
}

export default function App() {
  const initialLocation = parseLocationState();
  const [showSplash, setShowSplash] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [watermarkBroken, setWatermarkBroken] = useState(false);

  const [route, setRoute] = useState<RouteView>(initialLocation.route);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(() => {
    try {
      const seen = localStorage.getItem(ONBOARDING_SEEN_KEY);
      return !seen && initialLocation.route === 'home' && !getSession();
    } catch {
      return false;
    }
  });
  const [showGetStartedModal, setShowGetStartedModal] = useState(false);
  const [getStartedPreLgaId, setGetStartedPreLgaId] = useState<string | undefined>(undefined);

  const [prefillLgaId, setPrefillLgaId] = useState<string | undefined>(undefined);
  const [regMode, setRegMode] = useState<'referral' | 'search' | 'leader' | undefined>(
    initialLocation.referralCode ? 'referral' : undefined,
  );
  const [initialReferralCode, setInitialReferralCode] = useState<string | undefined>(
    initialLocation.referralCode,
  );
  const [session, setAppSession] = useState<AuthSession | null>(() => getSession());
  const [members, setMembers] = useState<Member[]>(() => readStore().members);
  const [groups, setGroups] = useState<SupportGroup[]>(() => readStore().groups);
  const [positions, setPositions] = useState<string[]>(() => readStore().positions);
  const [ads, setAds] = useState<AdItem[]>(() => readStore().ads);
  const [transfers, setTransfers] = useState<TransferAuditEntry[]>(
    () => readStore().transfers ?? [],
  );
  const [announcements] = useState<OfficialAnnouncement[]>(() => readStore().announcements);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restriction
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dismissOnboardingModal = useCallback(() => {
    setShowOnboardingModal(false);
    try {
      localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const openGetStarted = useCallback((lgaId?: string) => {
    setGetStartedPreLgaId(lgaId);
    setShowGetStartedModal(true);
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    setToasts((prev) => [...prev, {id: Date.now() + Math.random(), type, message}]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [m, g, p, a, t] = await Promise.all([
        listMembers(),
        listGroups(),
        listPositions(),
        listAds(),
        listTransfers(),
        new Promise((resolve) => window.setTimeout(resolve, 480)),
      ]);
      setMembers(m);
      setGroups(g);
      setPositions(p);
      setAds(a);
      setTransfers(t);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Ensure every route change lands cleanly at the top of the page (LandingPage first, not footer)
  useEffect(() => {
    window.scrollTo({top: 0, left: 0, behavior: 'auto'});
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseLocationState();
      setRoute(parsed.route);
      if (parsed.referralCode) {
        setInitialReferralCode(parsed.referralCode);
        setRegMode('referral');
      }
      window.scrollTo({top: 0, left: 0, behavior: 'auto'});
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((target: RouteView, options?: NavigateOptions) => {
    if (options?.lgaId) {
      setPrefillLgaId(options.lgaId);
    }
    if (options?.regMode) {
      setRegMode(options.regMode);
    } else if (options?.referralCode) {
      setRegMode('referral');
    } else if (target === 'register' && !options) {
      setRegMode(undefined);
    }
    if (options?.referralCode !== undefined) {
      setInitialReferralCode(options.referralCode);
    } else if (target !== 'register') {
      setInitialReferralCode(undefined);
    }

    setRoute(target);
    window.location.hash = target;
    window.scrollTo({top: 0, left: 0, behavior: 'auto'});
  }, []);

  const handleAuthenticated = useCallback(
    (nextSession: AuthSession) => {
      setAppSession(nextSession);
      const dest: RouteView =
        nextSession.role === 'super_admin'
          ? 'admin'
          : nextSession.role === 'coordinator'
          ? 'coordinator'
          : 'member';
      navigate(dest);
    },
    [navigate],
  );

  const handleLogout = useCallback(() => {
    setSession(null);
    setAppSession(null);
    addToast('info', 'Signed out of SGM-Hub portal.');
    navigate('home');
  }, [addToast, navigate]);

  const handleMemberRegistered = useCallback(
    (member: Member) => {
      void refreshData();
      if (!session) {
        const matchedGroup = groups.find((g) => g.id === member.groupId);
        const isLeader = member.roleIntent === 'Group Leader';
        const nextSession: AuthSession = {
          role: isLeader ? 'coordinator' : 'member',
          displayName: member.fullName,
          title: `${member.position} · ${member.ward}, ${member.lgaName}`,
          email: member.email || member.phone,
          assignedGroupId: member.groupId,
          assignedGroupName: member.groupName,
          referralCode: matchedGroup?.referralCode,
          membershipId: member.membershipId,
        };
        setAppSession(nextSession);
        setSession(nextSession);
      }
    },
    [groups, refreshData, session],
  );

  const renderPage = () => {
    if (route === 'admin') {
      if (!session || session.role !== 'super_admin') {
        return (
          <LoginPage
            onAuthenticated={handleAuthenticated}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      }
      return (
        <AdminDashboard
          session={session}
          members={members}
          groups={groups}
          positions={positions}
          ads={ads}
          transfers={transfers}
          onRefreshData={refreshData}
          onLogout={handleLogout}
          onToast={addToast}
        />
      );
    }

    if (route === 'coordinator') {
      if (!session || (session.role !== 'coordinator' && session.role !== 'super_admin')) {
        return (
          <LoginPage
            onAuthenticated={handleAuthenticated}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      }
      return (
        <CoordinatorDashboard
          loading={isLoadingData}
          session={session}
          members={members}
          groups={groups}
          positions={positions}
          onRefreshData={refreshData}
          onLogout={handleLogout}
          onToast={addToast}
        />
      );
    }

    if (route === 'member') {
      if (!session) {
        return (
          <LoginPage
            onAuthenticated={handleAuthenticated}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      }
      return (
        <MemberDashboard
          session={session}
          members={members}
          groups={groups}
          ads={ads}
          announcements={announcements}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      );
    }

    switch (route) {
      case 'leadership':
        return (
          <LeadershipPage
            onOpenGetStarted={() => openGetStarted()}
            onNavigate={navigate}
          />
        );
      case 'governor-works':
        return (
          <GovernorWorksPage
            onOpenGetStarted={() => openGetStarted()}
            onNavigate={navigate}
          />
        );
      case 'onboarding':
        return (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-14">
            <OnboardingShell
              variant="inline"
              onOpenGetStarted={() => openGetStarted()}
              onNavigate={navigate}
            />
          </div>
        );
      case 'register':
        return (
          <RegisterPage
            members={members}
            groups={groups}
            positions={positions}
            ads={ads}
            prefillLgaId={prefillLgaId}
            initialMode={regMode}
            initialReferralCode={initialReferralCode}
            onMemberRegistered={handleMemberRegistered}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      case 'structure':
        return (
          <StructurePage
            members={members}
            groups={groups}
            onNavigate={navigate}
          />
        );
      case 'login':
        return (
          <LoginPage
            onAuthenticated={handleAuthenticated}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'contact':
        return <ContactPage onToast={addToast} />;
      case 'privacy':
        return <PrivacyPage />;
      case 'home':
      default:
        return (
          <LandingPage
            loading={isLoadingData}
            members={members}
            groups={groups}
            ads={ads}
            onOpenOnboardingModal={() => setShowOnboardingModal(true)}
            onOpenGetStarted={openGetStarted}
            onNavigate={navigate}
          />
        );
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 transition-colors duration-200">
      {/* Subtle Kwara State Map Watermark Across All Pages */}
      {!watermarkBroken && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden flex items-center justify-center no-print"
        >
          <img
            src={KWARA_MAP_WATERMARK_URL}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setWatermarkBroken(true)}
            className="w-[92vw] max-w-4xl max-h-[85vh] object-contain opacity-[0.045] dark:opacity-[0.04] mix-blend-multiply dark:mix-blend-screen"
          />
        </div>
      )}

      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      <Navigation
        currentRoute={route}
        session={session}
        groups={groups}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={(r) => navigate(r)}
        onOpenGetStarted={() => openGetStarted()}
        onLogout={handleLogout}
      />
      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {showOnboardingModal && !showSplash && (
        <OnboardingShell
          variant="modal"
          onOpenGetStarted={() => {
            dismissOnboardingModal();
            openGetStarted();
          }}
          onNavigate={(r) => navigate(r)}
          onClose={dismissOnboardingModal}
        />
      )}

      <GetStartedModal
        open={showGetStartedModal}
        initialLgaId={getStartedPreLgaId}
        onClose={() => setShowGetStartedModal(false)}
        onProceed={(target, opts) => navigate(target, opts)}
      />

      <main key={route} className="relative z-10 flex-1 animate-page-enter">
        {renderPage()}
      </main>

      <Footer onNavigate={(r) => navigate(r)} />
    </div>
  );
}
