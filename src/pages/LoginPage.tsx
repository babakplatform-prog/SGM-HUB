import React, {useState} from 'react';
import {ShieldCheck, Users, IdCard, ArrowRight, KeyRound} from 'lucide-react';
import {BG_PORTAL_SECURITY} from '../data/kwaraConfig';
import type {AuthSession, RouteView, UserRole} from '../types';
import {loginWithCredentials, loginWithDemoRole} from '../services/authService';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface LoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onAuthenticated,
  onNavigate,
  onToast,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const handleCredentialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginWithCredentials(identifier, passcode);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    onToast('success', `Signed in as ${res.session.displayName}`);
    onAuthenticated(res.session);
  };

  const handleDemoSwitch = (role: UserRole) => {
    const session = loginWithDemoRole(role);
    onToast('success', `Switched to ${session.displayName}`);
    onAuthenticated(session);
  };

  return (
    <div className="space-y-10 pb-14">
      <PageHeaderBanner
        imageUrl={BG_PORTAL_SECURITY}
        imageAlt="Modern sunlit Kwara civic administration atrium"
        kicker="SGM-Hub Role-Based Access Portal"
        title="Sign In to Your SGM-Hub Portal"
        description="Access your Digital Membership ID, Group Leader Roster Dashboard, or Super Admin Anti-Duplication Console."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleCredentialSubmit}
          className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-5"
          noValidate
        >
          <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
            <KeyRound className="w-5 h-5 text-[#F97316]" />
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Credential Login
            </h2>
          </div>

          <div>
            <label
              htmlFor="login-id"
              className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Membership ID, Phone, or Official Email
            </label>
            <input
              id="login-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. KW-SGM-ILW-004821 or admin@kwarasgm.gov.ng"
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <label
              htmlFor="login-pass"
              className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Access Passcode
            </label>
            <input
              id="login-pass"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode (min. 4 characters)"
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-[#475569] dark:text-slate-400 pt-1">
            Not yet registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
            >
              Complete SGM-Hub registration
            </button>
          </p>
        </form>

        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Quick Stakeholder Demo Switcher
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400">
              Preview each role-scoped dashboard immediately with pre-seeded Kwara State data.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                role: 'super_admin' as UserRole,
                title: 'Super Administrator',
                subtitle:
                  'Statewide KPIs, VIN Audit, Group Transfer Trail, CSV Export & Ad CMS',
                account: 'Hon. Ibrahim Kehinde MAGAJI',
                icon: ShieldCheck,
              },
              {
                role: 'coordinator' as UserRole,
                title: 'Group Leader Dashboard',
                subtitle: 'Group Roster, VIN Validation, Manual Member Entry & CSV Export',
                account: 'Comr. Abdullahi Sulaiman',
                icon: Users,
              },
              {
                role: 'member' as UserRole,
                title: 'Registered Member',
                subtitle: 'Digital Membership ID Card (KW-SGM-ILW-004821) & Office Bulletins',
                account: 'Abdullahi Sulaiman',
                icon: IdCard,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleDemoSwitch(item.role)}
                  className="w-full text-left rounded-2xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#F97316] bg-white dark:bg-slate-900 hover:bg-[#FFF7ED]/50 dark:hover:bg-slate-800 p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm sm:text-base text-[#0F172A] dark:text-white">
                        {item.title}
                      </div>
                      <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] mt-0.5 truncate">
                        {item.account}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-400 mt-1">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#F97316] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
