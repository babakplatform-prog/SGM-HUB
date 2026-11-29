import React, {useEffect, useState} from 'react';
import {ApcLogoMark, ApcSpinningLoader, KwaraStateLogoMark} from './BrandAssets';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({onComplete}) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1000);
    const doneTimer = window.setTimeout(() => onComplete(), 1350);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-label="Loading SGM-Hub Kwara State"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-white dark:bg-slate-950 px-6 transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-sm space-y-5">
        <div className="flex items-center gap-4">
          <ApcLogoMark className="w-14 h-14 drop-shadow-sm" />
          <KwaraStateLogoMark className="w-14 h-14 drop-shadow-sm" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C] dark:text-[#FB923C]">
            Kwara State Government
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            SGM-Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-400">
            Office of the Special Adviser on Support Group Mobilization
          </p>
        </div>

        <ApcSpinningLoader label="" sizeClass="w-8 h-8" />
      </div>
    </div>
  );
};
