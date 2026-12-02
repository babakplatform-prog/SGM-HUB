import React, {useMemo} from 'react';
import {motion} from 'motion/react';
import {
  Home,
  UserPlus,
  MapPin,
  IdCard,
  Sun,
  Moon,
  Compass,
} from 'lucide-react';
import type {AuthSession, RouteView, SupportGroup} from '../types';
import {
  ApcLogoMark,
  GroupAssociationLogo,
  KwaraStateLogoMark,
} from './BrandAssets';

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
}) => {
  const go = (route: RouteView) => {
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
      {/* Fixed Top Continuous Scrolling Ribbon + Compact Institutional Header */}
      <div className="fixed top-0 left-0 right-0 z-40 no-print">
        <div
          aria-label="Campaign highlight announcement ribbon"
          className="h-6 sm:h-7 bg-[#0F172A] dark:bg-slate-950 text-white border-b border-[#EA580C]/40 overflow-hidden flex items-center"
        >
          <div className="animate-sgm-marquee flex items-center text-[10px] sm:text-[11px] font-semibold tracking-wide text-orange-100 whitespace-nowrap">
            {[0, 1, 2, 3].map((copyIdx) => (
              <span key={copyIdx} className="inline-flex items-center gap-6 sm:gap-8 px-4 sm:px-6">
                <span>{RIBBON_TEXT}</span>
                <span aria-hidden="true" className="text-[#F97316]">
                  ★
                </span>
              </span>
            ))}
          </div>
        </div>

        <header className="bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 transition-colors">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-12 md:h-[60px] flex items-center justify-between gap-2 sm:gap-6">
            {/* Top-Left: Official APC Emblem + SGM-Hub Title */}
            <div className="flex items-center gap-2 shrink-0 min-w-0">
              <motion.button
                type="button"
                whileTap={{scale: 0.92}}
                onClick={() => go('home')}
                title="APC Grassroots Support Group Mobilization — Home"
                aria-label="APC Emblem — Go to Home"
                className="p-0.5 rounded-xl hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <ApcLogoMark className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 shrink-0" />
              </motion.button>

              <button
                type="button"
                onClick={() => go('home')}
                aria-label="SGM-Hub Home"
                className="flex flex-col text-left whitespace-nowrap shrink-0 rounded-lg pr-1 py-0.5 focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <span className="font-display text-sm sm:text-[15px] md:text-base font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-none">
                  SGM-Hub
                </span>
                <span className="text-[9px] sm:text-[10px] font-semibold text-[#EA580C] dark:text-[#FB923C] leading-tight mt-0.5">
                  Kwara State
                </span>
              </button>
            </div>

            {/* Center: Single-Line Nav Links & Portal Access (Desktop) */}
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
                      <motion.span
                        layoutId="desktop-nav-underline"
                        transition={{type: 'spring', stiffness: 420, damping: 32}}
                        aria-hidden="true"
                        className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-[#F97316]"
                      />
                    )}
                  </button>
                );
              })}

              <motion.button
                type="button"
                whileTap={{scale: 0.96}}
                onClick={onOpenGetStarted}
                className="px-3.5 py-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors shadow-xs"
              >
                Get Started
              </motion.button>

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
                      className="w-6 h-6 shrink-0 rounded-full"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {userInitials}
                    </span>
                  )}
                  <span className="flex flex-col text-left min-w-0">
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
                <motion.button
                  type="button"
                  whileTap={{scale: 0.96}}
                  onClick={() => go('login')}
                  className="inline-flex items-center justify-center rounded-full border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#FED7AA] text-[#0F172A] dark:text-white text-xs font-semibold px-3.5 py-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </motion.button>
              )}
            </nav>

            {/* Top-Right: Strictly Theme Toggle & Kwara State Government Logo Only */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <motion.button
                type="button"
                whileTap={{scale: 0.9}}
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
              </motion.button>

              <motion.button
                type="button"
                whileTap={{scale: 0.92}}
                onClick={() => go('leadership')}
                title="Kwara State Government — Leadership & Completed Projects"
                aria-label="Kwara State Government Logo — View Leadership & Projects"
                className="p-0.5 rounded-full hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#006837] shrink-0"
              >
                <KwaraStateLogoMark className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 shrink-0" />
              </motion.button>
            </div>
          </div>
        </header>
      </div>

      {/* Exact Spacer Matching Fixed Ribbon + Header Height */}
      <div aria-hidden="true" className="h-[72px] md:h-[88px] shrink-0 no-print" />

      {/* Mobile Bottom Dock: Safe-Area Flush & Zero-Overflow */}
      <nav
        aria-label="Mobile quick dock"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 no-print bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-slate-800 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(15,23,42,0.08)] dark:shadow-[0_-6px_22px_rgba(0,0,0,0.4)]"
      >
        <div className="mx-auto max-w-lg px-1.5 py-1 grid grid-cols-5 items-center gap-0.5">
          {[
            {
              key: 'home',
              label: 'Home',
              icon: Home,
              active: currentRoute === 'home',
              onClick: () => go('home'),
            },
            {
              key: 'structure',
              label: 'Chapters',
              icon: MapPin,
              active: currentRoute === 'structure',
              onClick: () => go('structure'),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.key}
                type="button"
                whileTap={{scale: 0.92}}
                onClick={item.onClick}
                className={`relative min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                  item.active
                    ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{type: 'spring', stiffness: 450, damping: 34}}
                    aria-hidden="true"
                    className="absolute inset-0.5 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/40 -z-10"
                  />
                )}
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
              </motion.button>
            );
          })}

          <motion.button
            type="button"
            whileTap={{scale: 0.93}}
            onClick={onOpenGetStarted}
            className={`min-h-[44px] mx-0.5 flex flex-col items-center justify-center rounded-xl shadow-xs transition-colors ${
              currentRoute === 'register'
                ? 'bg-[#EA580C] text-white'
                : 'bg-[#F97316] text-white hover:bg-[#EA580C]'
            }`}
          >
            <UserPlus className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-semibold leading-tight mt-0.5 whitespace-nowrap">
              Register
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{scale: 0.92}}
            onClick={() => go(portalRoute)}
            className={`relative min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              isPortalActive
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold'
                : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            {isPortalActive && (
              <motion.span
                layoutId="mobile-dock-pill"
                transition={{type: 'spring', stiffness: 450, damping: 34}}
                aria-hidden="true"
                className="absolute inset-0.5 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/40 -z-10"
              />
            )}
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
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap max-w-[60px] truncate">
              {session?.role === 'coordinator' && assignedGroup
                ? assignedGroup.acronym
                : 'Portal'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{scale: 0.92}}
            onClick={() => go('about')}
            className={`relative min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              currentRoute === 'about'
                ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold'
                : 'text-[#475569] dark:text-slate-400'
            }`}
            aria-label="SA Mission and Vision"
          >
            {currentRoute === 'about' && (
              <motion.span
                layoutId="mobile-dock-pill"
                transition={{type: 'spring', stiffness: 450, damping: 34}}
                aria-hidden="true"
                className="absolute inset-0.5 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/40 -z-10"
              />
            )}
            <Compass className="w-[18px] h-[18px]" />
            <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">Mission</span>
          </motion.button>
        </div>
      </nav>
    </>
  );
};
