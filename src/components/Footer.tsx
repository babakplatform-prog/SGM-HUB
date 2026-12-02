import React from 'react';
import type {RouteView} from '../types';
import {ApcLogoMark, KwaraStateLogoMark} from './BrandAssets';

export const Footer: React.FC<{onNavigate: (route: RouteView) => void}> = ({onNavigate}) => {
  return (
    <footer className="relative z-10 bg-[#F8FAFC]/95 dark:bg-slate-900/95 border-t border-[#E2E8F0] dark:border-slate-800 pt-10 sm:pt-12 pb-20 md:pb-12 no-print transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <ApcLogoMark className="w-9 h-9 shrink-0" />
              <KwaraStateLogoMark className="w-9 h-9 shrink-0" />
              <div>
                <div className="font-display font-extrabold text-base text-[#0F172A] dark:text-white">
                  SGM-Hub
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-400">
                  Support Group Mobilization · Office of the Special Adviser, Kwara State
                </div>
              </div>
            </div>
            <p className="text-sm text-[#475569] dark:text-slate-400 max-w-md leading-relaxed">
              Centralized digital registry, unique VIN anti-duplication verification, Digital ID
              issuance, and civic communication hub across all 16 LGAs of Kwara State.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white mb-3">Quick Links</h3>
            <ul className="space-y-2 text-sm text-[#475569] dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Home Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('leadership')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Leadership &amp; Governor Projects
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Member &amp; Leader Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('structure')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Kwara 16-LGA Chapters
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('verify')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Verify Membership ID
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Group Leader &amp; Admin Login
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white mb-3">
              Governance &amp; Liaison
            </h3>
            <ul className="space-y-2 text-sm text-[#475569] dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  SA Mission, Vision &amp; Mandate
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  Contact &amp; Support Desk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                >
                  NDPA 2023 Privacy Notice
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#475569] dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} SGM-Hub — Office of the Special Adviser on Support Group
            Mobilization, Kwara State Government.
          </p>
          <p>Data handled in compliance with the Nigeria Data Protection Act (NDPA 2023).</p>
        </div>
      </div>
    </footer>
  );
};
