import React, {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {
  ShieldCheck,
  Users,
  IdCard,
  ArrowRight,
  KeyRound,
  QrCode,
  UserPlus,
  Lock,
} from 'lucide-react';
import {BG_PORTAL_SECURITY} from '../data/kwaraConfig';
import type {AuthSession, RouteView} from '../types';
import {
  fetchAuthStatus,
  loginWithCredentialsAsync,
  setupInitialAdminAsync,
} from '../services/authService';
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
  const [submitting, setSubmitting] = useState(false);

  const [adminConfigured, setAdminConfigured] = useState<boolean>(true);
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupError, setSetupError] = useState('');
  const [settingUpAdmin, setSettingUpAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAuthStatus()
      .then((status) => {
        if (active) setAdminConfigured(status.adminConfigured);
      })
      .catch(() => {
        // Ignore offline status lookup
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await loginWithCredentialsAsync(identifier, passcode);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onToast('success', `Signed in as ${res.session.displayName}`);
      onAuthenticated(res.session);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitialAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    if (setupPasscode.trim().length < 8) {
      setSetupError('Super Admin passcode must be at least 8 characters long.');
      return;
    }
    if (setupPasscode !== setupConfirm) {
      setSetupError('Passcodes do not match.');
      return;
    }
    setSettingUpAdmin(true);
    try {
      const res = await setupInitialAdminAsync(setupPasscode.trim());
      if (!res.ok) {
        setSetupError(res.error);
        return;
      }
      setAdminConfigured(true);
      onToast('success', 'Super Admin passcode configured and signed in.');
      onAuthenticated(res.session);
    } finally {
      setSettingUpAdmin(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 pb-14">
      <PageHeaderBanner
        imageUrl={BG_PORTAL_SECURITY}
        imageAlt="Modern sunlit Kwara civic administration atrium"
        kicker="SGM-Hub Role-Based Access Portal"
        title="Sign In to Your SGM-Hub Portal"
        description="Access your Digital Membership ID, Group Leader Roster Dashboard, or Super Admin Anti-Duplication Console."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <motion.form
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.25}}
          onSubmit={handleCredentialSubmit}
          className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5 shadow-xs"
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
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. KW-SGM-ILW-004821, 0803..., or email"
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base sm:text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <label
              htmlFor="login-pass"
              className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
            >
              Portal Password, Admin Passcode, or Member VIN
            </label>
            <input
              id="login-pass"
              type="password"
              autoComplete="current-password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter password, passcode, or Voter VIN"
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base sm:text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-red-300">
              {error}
            </div>
          )}

          <motion.button
            whileTap={{scale: 0.985}}
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <span>{submitting ? 'Verifying Credentials...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-400">
            <span>
              New member or leader?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
              >
                Register now
              </button>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('verify')}
              className="inline-flex items-center gap-1 font-semibold text-[#0F172A] dark:text-slate-200 hover:text-[#EA580C]"
            >
              <QrCode className="w-3.5 h-3.5 text-[#F97316]" />
              <span>Verify Digital ID</span>
            </button>
          </div>
        </motion.form>

        <motion.div
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.28, delay: 0.05}}
          className="lg:col-span-6 space-y-4"
        >
          {!adminConfigured && (
            <form
              onSubmit={handleInitialAdminSetup}
              className="rounded-2xl border-2 border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/35 p-5 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F97316] text-white flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-[#0F172A] dark:text-white">
                    First-Run Super Admin Passcode Setup
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                    No Super Admin passcode has been configured yet. Create your private passcode
                    once to unlock <span className="font-mono-id">admin@kwarasgm.gov.ng</span>.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    New Admin Passcode (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    value={setupPasscode}
                    onChange={(e) => setSetupPasscode(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full min-h-[44px] rounded-xl border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-base sm:text-sm text-[#0F172A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Confirm Passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full min-h-[44px] rounded-xl border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-base sm:text-sm text-[#0F172A] dark:text-white"
                  />
                </div>
              </div>

              {setupError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {setupError}
                </div>
              )}

              <motion.button
                whileTap={{scale: 0.985}}
                type="submit"
                disabled={settingUpAdmin}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#FB923C]" />
                <span>{settingUpAdmin ? 'Configuring...' : 'Configure & Open Admin Console'}</span>
              </motion.button>
            </form>
          )}

          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Portal Access Guide
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400">
              All sessions are verified against the SGM-Hub encrypted SQLite registry.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                title: 'Registered Members',
                desc: 'Sign in with your Membership ID (or Phone) and your registered Voter VIN or Phone Number to view your Digital ID Card and approval updates.',
                icon: IdCard,
                actionLabel: 'Member Self-Registration',
                onClick: () => onNavigate('register'),
              },
              {
                title: 'Group Leaders & Coordinators',
                desc: 'Sign in with your Membership ID, Phone, or Email and the password created during Group Leader registration to manage your chapter and approve members.',
                icon: Users,
                actionLabel: 'Register Group Leader',
                onClick: () => onNavigate('register'),
              },
              {
                title: 'Super Administrator (State Secretariat)',
                desc: 'Sign in using admin@kwarasgm.gov.ng and your configured State Secretariat passcode for VIN audits, transfers, and Ad CMS management.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex items-start gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#0F172A] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                    {item.actionLabel && item.onClick && (
                      <button
                        type="button"
                        onClick={item.onClick}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline pt-0.5"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{item.actionLabel}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
