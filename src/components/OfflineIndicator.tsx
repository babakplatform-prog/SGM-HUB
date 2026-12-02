import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{opacity: 0, y: -10}}
          animate={{opacity: 1, y: 0}}
          exit={{opacity: 0, y: -10}}
          className="fixed top-20 md:top-24 right-3 sm:right-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/90 px-3 py-2 text-[11px] sm:text-xs font-semibold text-amber-900 dark:text-amber-100 shadow-md"
        >
          <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <span>Offline Mode — Local cached view</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
