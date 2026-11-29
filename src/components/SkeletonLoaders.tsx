import React from 'react';
import {ApcSpinningLoader} from './BrandAssets';

export const LandingSkeletonLoader: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading SGM-Hub homepage"
    className="relative min-h-[75vh] space-y-10 pb-16"
  >
    {/* Subtle Centered Spinning G Loader */}
    <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
      <div className="rounded-full bg-white/90 dark:bg-slate-900/90 border border-[#E2E8F0] dark:border-slate-800 px-4 py-3 shadow-sm backdrop-blur-xs">
        <ApcSpinningLoader label="" sizeClass="w-8 h-8" />
      </div>
    </div>

    {/* Compact Banner Strip Skeleton */}
    <div className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 animate-pulse">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-video rounded-xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>

      {/* Hero Skeleton */}
      <div className="w-full h-[460px] sm:h-[500px] bg-slate-200/80 dark:bg-slate-900 animate-pulse flex items-end">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-4">
          <div className="h-4 w-44 rounded bg-slate-300 dark:bg-slate-800" />
          <div className="h-9 w-3/4 max-w-xl rounded-lg bg-slate-300 dark:bg-slate-800" />
          <div className="h-4 w-2/3 max-w-lg rounded bg-slate-300 dark:bg-slate-800" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-40 rounded-xl bg-orange-300/60 dark:bg-orange-900/40" />
            <div className="h-11 w-36 rounded-xl bg-slate-300 dark:bg-slate-800" />
          </div>
        </div>
      </div>

      {/* KPI Metrics Skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
          >
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-16 rounded bg-slate-300 dark:bg-slate-700" />
          </div>
        ))}
      </div>
    </div>

    {/* Paged Onboarding Skeleton */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4 animate-pulse">
      <div className="h-7 w-56 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-72 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-slate-100 dark:bg-slate-900" />
    </div>
  </div>
);

export const CoordinatorSkeletonLoader: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading Group Leader Dashboard"
    className="relative min-h-[75vh] space-y-8 pb-12"
  >
    {/* Subtle Centered Spinning G Loader */}
    <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
      <div className="rounded-full bg-white/90 dark:bg-slate-900/90 border border-[#E2E8F0] dark:border-slate-800 px-4 py-3 shadow-sm backdrop-blur-xs">
        <ApcSpinningLoader label="" sizeClass="w-8 h-8" />
      </div>
    </div>

    {/* Banner Skeleton */}
    <div className="h-44 sm:h-52 bg-slate-200 dark:bg-slate-900 animate-pulse border-b border-[#E2E8F0] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-300 dark:bg-slate-800 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3.5 w-44 rounded bg-slate-300 dark:bg-slate-800" />
          <div className="h-7 w-72 rounded bg-slate-300 dark:bg-slate-700" />
          <div className="h-3.5 w-56 rounded bg-slate-300 dark:bg-slate-800" />
        </div>
      </div>
    </div>

    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 animate-pulse">
      {/* Referral Card Skeleton */}
      <div className="h-36 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-slate-100 dark:bg-slate-900" />

      {/* 3 KPIs Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
          >
            <div className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-8 w-20 rounded bg-slate-300 dark:bg-slate-700" />
          </div>
        ))}
      </div>

      {/* Table Rows Skeleton */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        ))}
      </div>
    </div>
  </div>
);
