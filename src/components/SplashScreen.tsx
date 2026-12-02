import React, {useEffect} from 'react';
import {motion} from 'motion/react';
import {ApcLogoMark, ApcSpinningLoader, KwaraStateLogoMark} from './BrandAssets';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({onComplete}) => {
  useEffect(() => {
    const doneTimer = window.setTimeout(() => onComplete(), 1100);
    return () => {
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      role="status"
      aria-label="Loading SGM-Hub Kwara State"
      initial={{opacity: 1}}
      animate={{opacity: 1}}
      exit={{opacity: 0, transition: {duration: 0.35, ease: 'easeOut'}}}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white dark:bg-slate-950 px-6"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.94, y: 10}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
        className="flex flex-col items-center text-center max-w-sm space-y-5"
      >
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
      </motion.div>
    </motion.div>
  );
};
