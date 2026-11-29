import React from 'react';
import {BG_PORTAL_SECURITY} from '../data/kwaraConfig';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="space-y-10 pb-14">
      <PageHeaderBanner
        imageUrl={BG_PORTAL_SECURITY}
        imageAlt="Secure civic records atrium representing NDPA 2023 data protection"
        kicker="Nigeria Data Protection Act (NDPA 2023) Compliance"
        title="SGM-Hub Data Privacy Notice & Terms of Use"
        description="Office of the Special Adviser on Support Group Mobilization · Kwara State Government"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="space-y-5 text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed">
          <section className="space-y-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              01. Purpose of Data Collection &amp; Single-VIN Integrity
            </h2>
            <p>
              Personal information submitted through SGM-Hub—including full name, contact phone
              number, residential address, Local Government Area, electoral ward, support group
              affiliation, and compulsory Voter&apos;s Identification Number (VIN)—is collected
              strictly for grassroots membership verification, preventing duplicate multi-group
              registrations, digital ID issuance, and official public mobilization communications
              across Kwara State.
            </p>
          </section>

          <section className="space-y-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              02. Lawful Basis &amp; Consent (NDPA 2023)
            </h2>
            <p>
              All member records are processed solely upon explicit, informed consent provided
              during registration in line with the Nigeria Data Protection Act (NDPA 2023). Members
              retain the right to access, rectify, or request deletion of their registration data
              through their Group Leader or the State Secretariat.
            </p>
          </section>

          <section className="space-y-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              03. Role-Scoped Access, Transfers &amp; Audit Safeguards
            </h2>
            <p>
              Access to member directories is strictly role-scoped. Individual members can view only
              their personal Digital ID card; Group Leaders can view and manage only members
              belonging to their assigned primary support group; Super Administrators oversee
              statewide verification, duplicate review flags, and auditable group/ward transfers.
            </p>
          </section>

          <section className="space-y-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              04. Contact the Data Protection Liaison
            </h2>
            <p>
              For data correction, group transfer appeals, or privacy inquiries, contact{' '}
              <strong className="text-[#0F172A] dark:text-white">
                supportgroups@kwarastate.gov.ng
              </strong>{' '}
              or visit the Office of the Special Adviser on Support Group Mobilization, Government
              House Complex, Ilorin, Kwara State.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
