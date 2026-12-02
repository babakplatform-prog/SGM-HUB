import {useCallback, useEffect, useState} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {KWARA_MAP_WATERMARK_URL} from './data/kwaraConfig';
import {readStore} from './services/apiClient';
import {
  getSession,
  logoutAsync,
  setSession,
  verifyServerSession,
} from './services/authService';
import {listAds} from './services/adsService';
import {getRegistrySnapshot} from './services/memberService';
import type {
  AdItem,
  AppNotification,
  AuthSession,
  Member,
  OfficialAnnouncement,
  PublicRegistryStats,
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
import {VerifyMemberPage} from './pages/VerifyMemberPage';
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
  'verify',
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
  verifyMembershipId?: string;
}

function parseLocationState(): {
  route: RouteView;
  referralCode?: string;
  verifyMembershipId?: string;
} {
  const rawHash = window.location.hash.replace(/^#/, '');
  const [hashPath, hashQuery = ''] = rawHash.split('?');
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(hashQuery);

  const verifyFromUrl =
    searchParams.get('verify')?.trim().toUpperCase() ||
    hashParams.get('verify')?.trim().toUpperCase() ||
    hashParams.get('id')?.trim().toUpperCase() ||
    undefined;

  const refFromUrl =
    searchParams.get('ref')?.trim().toUpperCase() ||
    hashParams.get('ref')?.trim().toUpperCase() ||
    undefined;

  const candidateRoute = hashPath as RouteView;
  if (verifyFromUrl) {
    return {
      route: 'verify',
      verifyMembershipId: verifyFromUrl,
    };
  }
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
  const [verifyMembershipId, setVerifyMembershipId] = useState<string | undefined>(
    initialLocation.verifyMembershipId,
  );
  const [session, setAppSession] = useState<AuthSession | null>(() => getSession());
  const [members, setMembers] = useState<Member[]>(() => readStore().members);
  const [groups, setGroups] = useState<SupportGroup[]>(() => readStore().groups);
  const [positions, setPositions] = useState<string[]>(() => readStore().positions);
  const [ads, setAds] = useState<AdItem[]>(() => readStore().ads);
  const [transfers, setTransfers] = useState<TransferAuditEntry[]>(
    () => readStore().transfers ?? [],
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => readStore().notifications ?? [],
  );
  const [publicStats, setPublicStats] = useState<PublicRegistryStats | undefined>(
    () => readStore().stats,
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
      const [snapshot, activeAds] = await Promise.all([getRegistrySnapshot(), listAds()]);
      setMembers(snapshot.members);
      setGroups(snapshot.groups);
      setPositions(snapshot.positions);
      setTransfers(snapshot.transfers);
      setNotifications(snapshot.notifications);
      setPublicStats(snapshot.stats);
      setAds(activeAds);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Reconcile server session & hydrate scoped SQLite store on mount
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const verified = await verifyServerSession();
      if (!active) return;
      setAppSession(verified);
      await refreshData();
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [refreshData]);

  // Ensure every route change lands cleanly at the top of the page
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
      if (parsed.verifyMembershipId) {
        setVerifyMembershipId(parsed.verifyMembershipId);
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
    if (options?.verifyMembershipId !== undefined) {
      setVerifyMembershipId(options.verifyMembershipId);
    } else if (target !== 'verify') {
      setVerifyMembershipId(undefined);
    }

    setRoute(target);
    window.location.hash =
      target === 'verify' && options?.verifyMembershipId
        ? `verify?verify=${encodeURIComponent(options.verifyMembershipId)}`
        : target;
    window.scrollTo({top: 0, left: 0, behavior: 'auto'});
  }, []);

  const handleAuthenticated = useCallback(
    (nextSession: AuthSession) => {
      setAppSession(nextSession);
      void refreshData();
      const dest: RouteView =
        nextSession.role === 'super_admin'
          ? 'admin'
          : nextSession.role === 'coordinator'
          ? 'coordinator'
          : 'member';
      navigate(dest);
    },
    [navigate, refreshData],
  );

  const handleLogout = useCallback(() => {
    void logoutAsync().then(() => refreshData());
    setAppSession(null);
    addToast('info', 'Signed out of SGM-Hub portal.');
    navigate('home');
  }, [addToast, navigate, refreshData]);

  const handleMemberRegistered = useCallback(
    (_member: Member) => {
      const serverSession = getSession();
      if (serverSession) {
        setAppSession(serverSession);
      }
      void refreshData();
    },
    [refreshData],
  );

  const handleLeaderRegistered = useCallback(
    (result: {member: Member; group: SupportGroup; session: AuthSession}) => {
      setAppSession(result.session);
      setSession(result.session);
      void refreshData();
      navigate('coordinator');
    },
    [navigate, refreshData],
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
          notifications={notifications}
          onRefreshData={refreshData}
          onOpenVerification={(id) => navigate('verify', {verifyMembershipId: id})}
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
          notifications={notifications}
          onRefreshData={refreshData}
          onNavigate={navigate}
          onOpenVerification={(id) => navigate('verify', {verifyMembershipId: id})}
          onLogout={handleLogout}
        />
      );
    }

    switch (route) {
      case 'verify':
        return (
          <VerifyMemberPage
            membershipId={verifyMembershipId}
            members={members}
            groups={groups}
            onNavigate={navigate}
          />
        );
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
            onLeaderRegistered={handleLeaderRegistered}
            onNavigate={navigate}
            onToast={addToast}
          />
        );
      case 'structure':
        return (
          <StructurePage
            members={members}
            groups={groups}
            stats={publicStats}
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
            stats={publicStats}
            onOpenOnboardingModal={() => setShowOnboardingModal(true)}
            onOpenGetStarted={openGetStarted}
            onNavigate={navigate}
          />
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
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

        <AnimatePresence>
          {showSplash && <SplashScreen key="splash" onComplete={() => setShowSplash(false)} />}
        </AnimatePresence>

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

        <AnimatePresence>
          {showOnboardingModal && !showSplash && (
            <OnboardingShell
              key="onboarding-modal"
              variant="modal"
              onOpenGetStarted={() => {
                dismissOnboardingModal();
                openGetStarted();
              }}
              onNavigate={(r) => navigate(r)}
              onClose={dismissOnboardingModal}
            />
          )}
        </AnimatePresence>

        <GetStartedModal
          open={showGetStartedModal}
          initialLgaId={getStartedPreLgaId}
          onClose={() => setShowGetStartedModal(false)}
          onProceed={(target, opts) => navigate(target, opts)}
        />

        <AnimatePresence mode="wait">
          <motion.main
            key={route}
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.18, ease: 'easeOut'}}
            className="relative z-10 flex-1"
          >
            {renderPage()}
          </motion.main>
        </AnimatePresence>

        <Footer onNavigate={(r) => navigate(r)} />
      </div>
    </MotionConfig>
  );
}
