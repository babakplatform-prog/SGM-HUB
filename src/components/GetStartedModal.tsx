import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {CheckCircle2, MapPin, Quote, ShieldCheck, UserPlus, Users, X} from 'lucide-react';
import {KWARA_LGAS, MOBILIZATION_QUOTES} from '../data/kwaraConfig';
import {fetchWardsByLga} from '../services/memberService';
import type {RouteView} from '../types';
import {ApcLogoMark, KwaraStateLogoMark} from './BrandAssets';

interface GetStartedModalProps {
  open: boolean;
  initialLgaId?: string;
  onClose: () => void;
  onProceed: (
    route: RouteView,
    options: {
      lgaId: string;
      regMode: 'search' | 'leader';
    },
  ) => void;
}

export const GetStartedModal: React.FC<GetStartedModalProps> = ({
  open,
  initialLgaId,
  onClose,
  onProceed,
}) => {
  const [selectedLgaId, setSelectedLgaId] = useState<string>(
    initialLgaId || KWARA_LGAS[0].id,
  );
  const [fetchedWards, setFetchedWards] = useState<string[]>(KWARA_LGAS[0].wards);
  const [loadingWards, setLoadingWards] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    if (initialLgaId && KWARA_LGAS.some((l) => l.id === initialLgaId)) {
      setSelectedLgaId(initialLgaId);
    }
  }, [initialLgaId]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingWards(true);
    void fetchWardsByLga(selectedLgaId).then((wards) => {
      if (active) {
        setFetchedWards(wards);
        setLoadingWards(false);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedLgaId, open]);

  const activeQuote = MOBILIZATION_QUOTES[0];
  const selectedLga =
    KWARA_LGAS.find((l) => l.id === selectedLgaId) ?? KWARA_LGAS[0];

  const handleChoose = (regMode: 'search' | 'leader') => {
    if (!consentChecked) return;
    onClose();
    onProceed('register', {lgaId: selectedLgaId, regMode});
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Mandate Quote, Consent & LGA Selection"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm no-print"
        >
          <motion.div
            initial={{opacity: 0, y: 28, scale: 0.97}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 20, scale: 0.97}}
            transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
            className="relative w-full max-w-lg rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
          >
            {/* Top Header with X Close Button */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#FFF7ED]/70 dark:bg-slate-950 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <ApcLogoMark className="w-8 h-8 shrink-0" />
                <KwaraStateLogoMark className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-white leading-tight truncate">
                    Before You Register
                  </h2>
                  <p className="text-[11px] text-[#475569] dark:text-slate-400 truncate">
                    Kwara State Support Group Mobilization
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white hover:bg-orange-50 dark:hover:bg-slate-700 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
              {/* Quick Inspirational Quote */}
              <blockquote className="rounded-xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/60 dark:bg-orange-950/25 p-3.5 sm:p-4 space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <Quote className="w-4 h-4 sm:w-5 sm:h-5 text-[#F97316] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-slate-100 leading-relaxed">
                    &ldquo;{activeQuote.quote}&rdquo;
                  </p>
                </div>
                <footer className="pl-6 sm:pl-7 text-[11px] sm:text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                  — {activeQuote.author}
                </footer>
              </blockquote>

              {/* Step A: Select Local Government Area */}
              <div className="space-y-1.5 sm:space-y-2">
                <label
                  htmlFor="modal-lga-select"
                  className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white"
                >
                  <MapPin className="w-4 h-4 text-[#F97316]" />
                  <span>1. Select Your Local Government Area (LGA)</span>
                </label>
                <select
                  id="modal-lga-select"
                  value={selectedLgaId}
                  onChange={(e) => setSelectedLgaId(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base sm:text-sm font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                >
                  {KWARA_LGAS.map((lga) => (
                    <option key={lga.id} value={lga.id}>
                      {lga.name} ({lga.zone})
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-slate-400 px-1">
                  <span>
                    Zone: <strong className="text-[#0F172A] dark:text-slate-200">{selectedLga.zone}</strong>
                  </span>
                  <span className="tabular-nums font-medium text-[#EA580C] dark:text-[#FB923C]">
                    {loadingWards
                      ? 'Fetching wards...'
                      : `${fetchedWards.length} Electoral Wards ready`}
                  </span>
                </div>
              </div>

              {/* Step B: Mandatory Consent Checkbox */}
              <label className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 cursor-pointer hover:border-[#FED7AA] transition-colors">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-[#F97316] shrink-0"
                />
                <span className="text-xs sm:text-[13px] text-[#0F172A] dark:text-slate-200 leading-snug">
                  <strong>2. Consent &amp; Verification:</strong> I agree to register truthfully under{' '}
                  <strong>{selectedLga.name} LGA</strong> with my valid Voter&apos;s Card (VIN) in
                  accordance with the SGM single-group policy and NDPA 2023.
                </span>
              </label>

              {/* Step C: Two Side-by-Side CTAs unlocked once Consent is checked */}
              <div className="space-y-2 pb-1">
                {!consentChecked && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#D97706] dark:text-amber-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Please check the consent box above to proceed.</span>
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <motion.button
                    type="button"
                    whileTap={consentChecked ? {scale: 0.97} : undefined}
                    disabled={!consentChecked}
                    onClick={() => handleChoose('search')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold px-4 py-2.5 shadow-sm transition-colors whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>Join Group</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={consentChecked ? {scale: 0.97} : undefined}
                    disabled={!consentChecked}
                    onClick={() => handleChoose('leader')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-700 bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#FED7AA]/50 disabled:opacity-45 disabled:cursor-not-allowed text-[#EA580C] dark:text-[#FB923C] text-xs sm:text-sm font-bold px-4 py-2.5 transition-colors whitespace-nowrap"
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>As a Group Leader</span>
                  </motion.button>
                </div>

                {consentChecked && (
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#16A34A] dark:text-emerald-400 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Consent confirmed · Routing straight to {selectedLga.name} LGA wards
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
