import React, {useMemo, useState} from 'react';
import {
  Home,
  UserPlus,
  MapPin,
  X,
  ChevronRight,
  Building2,
  Phone,
  Lock,
  LogOut,
  Users,
  LayoutDashboard,
  IdCard,
  Sun,
  Moon,
  Compass,
  Award,
} from 'lucide-react';
import type {AuthSession, RouteView, SupportGroup} from '../types';
import {
  ApcHamburgerIcon,
  ApcLogoMark,
  GroupAssociationLogo,
  KwaraStateLogoMark,
} from './BrandAssets';
import {PWAInstallButton} from './PWAInstallButton';

interface NavigationProps {
  currentRoute: RouteView;
  session: AuthSession | null;
  groups: SupportGroup[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (route: RouteView) => void;
  onOpenGetStarted: () => void;
  onLogout: () => void;
}

const RIBBON_TEXT =
  '✅ RE-ELECT PBAT 4 PRESIDENT  ·  VOTE ✅ A.A 4 SENATE  ·  SYD 4 GOV';

export const Navigation: React.FC<NavigationProps> = ({
  currentRoute,
  session,
  groups,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenGetStarted,
  onLogout,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const go = (route: RouteView) => {
    setDrawerOpen(false);
    onNavigate(route);
  };

  const portalRoute: RouteView = session
    ? session.role === 'super_admin'
      ? 'admin'
      : session.role === 'coordinator'
      ? 'coordinator'
      : 'member'
    : 'login';

  const assignedGroup = useMemo(() => {
    if (!session?.assignedGroupId) return null;
    return groups.find((g) => g.id === session.assignedGroupId) ?? null;
  }, [groups, session?.assignedGroupId]);

  const userInitials = useMemo(() => {
    if (!session?.displayName) return 'SG';
    return session.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }, [session?.displayName]);

  const desktopLinks: {label: string; route: RouteView}[] = [
    {label: 'Home', route: 'home'},
    {label: 'Leadership', route: 'leadership'},
    {label: 'Chapters', route: 'structure'},
    {label: 'Portal', route: portalRoute},
    {label: 'About', route: 'about'},
  ];

  const isPortalActive =
    currentRoute === 'login' ||
    currentRoute === 'member' ||
    currentRoute === 'coordinator' ||
    currentRoute === 'admin';

  return (
    <>
      {/* Fixed Top Continuous Scrolling Ribbon + Institutional Header */}
      <div className="fixed top-0 left-0 right-0 z-40 no-print">
        {/* Tiny Fixed Top Continuous Marquee Ribbon */}
        <div
          aria-label="Campaign highlight announcement ribbon"
          className="h-7 bg-[#0F172A] dark:bg-slate-950 text-white border-b border-[#EA580C]/40 overflow-hidden flex items-center"
        >
          <div className="animate-sgm-marquee flex items-center text-[11px] font-semibold tracking-wide text-orange-100 whitespace-nowrap">
            {[0, 1, 2, 3].map((copyIdx) => (
              <span key={copyIdx} className="inline-flex items-center gap-8 px-6">
                <span>{RIBBON_TEXT}</span>
                <span aria-hidden="true" className="text-[#F97316]">
                  ★
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Main Header Bar: APC Logo on Left, Kwara State Government Logo on Right */}
        <header className="bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 transition-colors">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[54px] md:h-[60px] flex items-center justify-between gap-3 sm:gap-6">
            {/* Top-Left: Official APC Emblem + SGM-Hub Title */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => go('home')}
                title="APC Grassroots Support Group Mobilization — Home"
                aria-label="APC Emblem — Go to Home"
                className="p-0.5 rounded-xl hover:opacity-90 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <ApcLogoMark className="w-8 h-8 md:w-9 md:h-9 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => go('home')}
                aria-label="SGM-Hub Home"
                className="flex flex-col text-left whitespace-nowrap shrink-0 rounded-lg pr-1 py-0.5 focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <span className="font-display text-sm sm:text-[15px] md:text-base font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-none">
                  SGM-Hub
                </span>
                <span className="text-[10px] font-semibold text-[#EA580C] dark:text-[#FB923C] leading-tight mt-0.5">
                  Kwara State
                </span>
              </button>
            </div>

            {/* Center: Single-Line Nav Links (Desktop) */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#475569] dark:text-slate-300"
            >
              {desktopLinks.map((item) => {
                const active =
                  item.route === portalRoute ? isPortalActive : currentRoute === item.route;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => go(item.route)}
                    className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold'
                        : 'hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-[#F97316]"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onOpenGetStarted}
                className="px-3.5 py-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors shadow-xs"
              >
                Get Started
              </button>
            </nav>

            {/* Top-Right: Theme Toggle, Portal Avatar (Group Logo + Leader Info when Group Account), Drawer Menu, & Kwara State Government Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-full border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 hover:border-[#FED7AA] dark:hover:border-orange-500/50 text-[#0F172A] dark:text-slate-100 transition-colors shrink-0"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#FB923C]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#475569]" />
                )}
              </button>

              {session ? (
                <button
                  type="button"
                  onClick={() => go(portalRoute)}
                  title={`${session.displayName}${
                    assignedGroup ? ` · ${assignedGroup.name}` : ''
                  }`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED] dark:bg-slate-900 pl-1 pr-2.5 py-0.5 hover:border-[#F97316] transition-colors shrink-0 max-w-[165px]"
                >
                  {session.role === 'coordinator' && assignedGroup ? (
                    <GroupAssociationLogo
                      group={assignedGroup}
                      className="w-7 h-7 shrink-0 rounded-full"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#F97316] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {userInitials}
                    </span>
                  )}
                  <span className="hidden sm:flex flex-col text-left min-w-0">
                    <span className="text-[11px] font-bold text-[#0F172A] dark:text-white truncate leading-tight">
                      {session.role === 'coordinator' && assignedGroup
                        ? assignedGroup.acronym
                        : session.displayName.split(' ')[0]}
                    </span>
                    <span className="text-[9px] font-medium text-[#EA580C] dark:text-[#FB923C] truncate leading-tight">
                      {session.role === 'coordinator'
                        ? session.displayName
                        : session.role === 'super_admin'
                        ? 'Super Admin'
                        : 'Member ID'}
                    </span>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => go('login')}
                  className="hidden sm:inline-flex items-center justify-center rounded-full border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#FED7AA] text-[#0F172A] dark:text-white text-xs font-semibold px-3.5 py-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center justify-center gap-1 min-h-[36px] min-w-[36px] px-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#FFF7ED] dark:hover:bg-slate-800 hover:border-[#FED7AA] text-[#0F172A] dark:text-slate-100 transition-colors shrink-0"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
              >
                <ApcHamburgerIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Separate Kwara State Government Logo on Top-Right */}
              <button
                type="button"
                onClick={() => go('leadership')}
                title="Kwara State Government — Leadership & Completed Projects"
                aria-label="Kwara State Government Logo — View Leadership & Projects"
                className="p-0.5 rounded-full hover:opacity-90 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#006837] shrink-0"
              >
                <KwaraStateLogoMark className="w-8 h-8 md:w-9 md:h-9 shrink-0" />
              </button>
            </div>
          </div>
        </header>
      </div>
      {/* Spacer matching fixed ribbon (28px) + header (54px/60px) height */}
      <div aria-hidden="true" className="h-[82px] md:h-[88px] shrink-0 no-print" />

      {/* Mobile Dock: Home | Chapters | Get Started | Portal Avatar | SA Mission & Vision (About) */}
      <nav
        aria-label="Mobile quick dock"
        className="md:hidden fixed bottom-2.5 left-3 right-3 z-40 no-print"
      >
        <div className="mx-auto max-w-md rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] px-1.5 py-1 grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => go('home')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              currentRoute === 'home'
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold bg-[#FFF7ED] dark:bg-orange-950/40'
                : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            <Home className="w-[18px] h-[18px]" />
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">Home</span>
          </button>

          <button
            type="button"
            onClick={() => go('structure')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              currentRoute === 'structure'
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold bg-[#FFF7ED] dark:bg-orange-950/40'
                : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            <MapPin className="w-[18px] h-[18px]" />
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">Chapters</span>
          </button>

          <button
            type="button"
            onClick={onOpenGetStarted}
            className={`min-h-[44px] mx-0.5 flex flex-col items-center justify-center rounded-xl shadow-xs transition-colors ${
              currentRoute === 'register'
                ? 'bg-[#EA580C] text-white'
                : 'bg-[#F97316] text-white hover:bg-[#EA580C]'
            }`}
          >
            <UserPlus className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-semibold leading-tight mt-0.5 whitespace-nowrap">
              Get Started
            </span>
          </button>

          <button
            type="button"
            onClick={() => go(portalRoute)}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              isPortalActive
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold bg-[#FFF7ED] dark:bg-orange-950/40'
                : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            {session?.role === 'coordinator' && assignedGroup ? (
              <GroupAssociationLogo
                group={assignedGroup}
                className="w-[20px] h-[20px] rounded-full"
              />
            ) : session ? (
              <span className="w-[20px] h-[20px] rounded-full bg-[#F97316] text-white text-[9px] font-bold flex items-center justify-center">
                {userInitials}
              </span>
            ) : (
              <IdCard className="w-[18px] h-[18px]" />
            )}
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">
              {session?.role === 'coordinator' && assignedGroup
                ? assignedGroup.acronym
                : 'Portal'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => go('about')}
            className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              currentRoute === 'about'
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold bg-[#FFF7ED] dark:bg-orange-950/40'
                : 'text-[#475569] dark:text-slate-400'
            }`}
            aria-label="SA Mission and Vision"
          >
            <Compass className="w-[18px] h-[18px]" />
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">Mission</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs no-print">
          <button
            type="button"
            aria-label="Close drawer backdrop"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 cursor-default"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation drawer"
            className="w-full max-w-sm bg-white dark:bg-slate-950 h-full shadow-2xl border-l border-[#E2E8F0] dark:border-slate-800 flex flex-col overflow-y-auto"
          >
            <div className="p-5 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#FFF7ED] dark:bg-slate-900 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ApcLogoMark className="w-9 h-9 shrink-0" />
                <KwaraStateLogoMark className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-base text-[#0F172A] dark:text-white truncate">
                    SGM-Hub
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-400 leading-snug">
                    Kwara State Support Group Mobilization
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#0F172A] dark:text-white hover:bg-orange-50 dark:hover:bg-slate-700 shrink-0"
                aria-label="Close navigation drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {session && (
              <div className="mx-5 mt-4 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-3">
                  {session.role === 'coordinator' && assignedGroup ? (
                    <GroupAssociationLogo group={assignedGroup} className="w-11 h-11 shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[#F97316] text-white font-display font-bold flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] truncate">
                      {assignedGroup ? assignedGroup.name : 'Signed In Account'}
                    </div>
                    <div className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                      {session.displayName}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 truncate">
                      {session.title}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => go(portalRoute)}
                    className="flex-1 min-h-[38px] rounded-lg bg-[#F97316] text-white text-xs font-semibold hover:bg-[#EA580C] transition-colors"
                  >
                    Open Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onLogout();
                    }}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[#DC2626]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            <div className="p-5 space-y-6 flex-1">
              {/* Appearance Toggle Row */}
              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-3.5 py-2.5">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                  Appearance Theme
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-100"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[#FB923C]" />
                      <span>Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-[#475569]" />
                      <span>Dark Mode</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400 mb-2">
                  Civic Directory
                </div>
                <div className="space-y-1">
                  {[
                    {label: 'Home & Movement Showcase', route: 'home' as RouteView, icon: Home},
                    {label: 'Leadership & Governor Projects', route: 'leadership' as RouteView, icon: Award},
                    {label: 'Kwara 16-LGA Chapters', route: 'structure' as RouteView, icon: MapPin},
                    {label: 'SA Mission, Vision & About', route: 'about' as RouteView, icon: Building2},
                    {label: 'Contact & Liaison Channels', route: 'contact' as RouteView, icon: Phone},
                    {label: 'NDPA 2023 Privacy Policy', route: 'privacy' as RouteView, icon: Lock},
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = currentRoute === item.route;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => go(item.route)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between text-sm transition-colors ${
                          active
                            ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-[#FB923C] font-semibold'
                            : 'text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenGetStarted();
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between text-sm text-[#EA580C] dark:text-[#FB923C] font-semibold hover:bg-[#FFF7ED] dark:hover:bg-slate-900 transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>Member & Leader Registration</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#F97316]" />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400 mb-2">
                  Role Portals & Dashboards
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => go(session?.role === 'member' ? 'member' : 'login')}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#FED7AA] hover:bg-[#FFF7ED] dark:hover:bg-slate-900 flex items-center justify-between text-sm text-[#0F172A] dark:text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <IdCard className="w-4 h-4 text-[#F97316]" />
                      <span>Member Digital ID Portal</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => go(session?.role === 'coordinator' ? 'coordinator' : 'login')}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#FED7AA] hover:bg-[#FFF7ED] dark:hover:bg-slate-900 flex items-center justify-between text-sm text-[#0F172A] dark:text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-[#F97316]" />
                      <span>Group Leader Dashboard</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => go(session?.role === 'super_admin' ? 'admin' : 'login')}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#FED7AA] hover:bg-[#FFF7ED] dark:hover:bg-slate-900 flex items-center justify-between text-sm text-[#0F172A] dark:text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-3">
                      <LayoutDashboard className="w-4 h-4 text-[#F97316]" />
                      <span>Super Admin Console</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400 mb-2">
                  Mobile Application (PWA)
                </div>
                <PWAInstallButton />
              </div>
            </div>

            <div className="p-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 text-xs text-[#475569] dark:text-slate-400">
              <p className="font-semibold text-[#0F172A] dark:text-slate-200">
                SGM-Hub · Office of the Special Adviser on Support Group Mobilization
              </p>
              <p className="mt-0.5">Government House Complex, Ilorin, Kwara State</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
