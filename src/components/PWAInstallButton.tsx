import React, {useState} from 'react';
import {Download, Smartphone, CheckCircle2, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{compact?: boolean}> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Installed as App</span>
      </div>
    );
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
          compact
            ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA] hover:bg-[#FED7AA]/50 px-3 py-2 text-xs'
            : 'w-full bg-[#F97316] text-white hover:bg-[#EA580C] px-4 py-2.5 text-sm shadow-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isIOS ? 'Install on iPhone / iPad' : 'Install Support Group App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </span>
                <h3 id="pwa-guide-title" className="text-base font-bold text-[#0F172A]">
                  Install App on Your Device
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100"
                aria-label="Close installation guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#475569] list-decimal pl-5">
                <li>
                  Tap the <strong className="text-[#0F172A]">Share</strong> button in the Safari
                  toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-[#0F172A]">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-[#0F172A]">Add</strong> to launch Support Group APP
                  fullscreen.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#475569] list-decimal pl-5">
                <li>
                  Open your browser menu (<strong className="text-[#0F172A]">⋮</strong> in Chrome or
                  Edge).
                </li>
                <li>
                  Select <strong className="text-[#0F172A]">Install App</strong> or{' '}
                  <strong className="text-[#0F172A]">Add to Home screen</strong>.
                </li>
                <li>Works offline for field registration and Digital ID display.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
