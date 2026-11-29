import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  IdCard,
  Pencil,
  ShieldAlert,
  ArrowLeftRight,
} from 'lucide-react';
import type {Member, MemberStatus, VerificationStatus} from '../types';
import {getVerificationBadgeStyle} from '../services/memberService';

interface MemberTableProps {
  members: Member[];
  onViewCard: (member: Member) => void;
  onEditMember?: (member: Member) => void;
  onTransferMember?: (member: Member) => void;
  onQuickStatusChange?: (memberId: string, status: MemberStatus) => void;
  onQuickVerifyChange?: (memberId: string, vStatus: VerificationStatus) => void;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

const StatusBadge: React.FC<{status: MemberStatus}> = ({status}) => {
  const Icon =
    status === 'Active'
      ? CheckCircle2
      : status === 'Pending' || status === 'Pending Approval'
      ? Clock
      : XCircle;
  const styles =
    status === 'Active'
      ? 'text-[#16A34A] bg-emerald-50 border-emerald-200'
      : status === 'Pending' || status === 'Pending Approval'
      ? 'text-[#D97706] bg-amber-50 border-amber-200'
      : 'text-[#DC2626] bg-red-50 border-red-200';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${styles}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

const VerificationBadge: React.FC<{status: VerificationStatus; reason?: string}> = ({
  status,
  reason,
}) => {
  const Icon =
    status === 'Verified'
      ? CheckCircle2
      : status === 'Flagged Duplicate'
      ? ShieldAlert
      : Clock;

  return (
    <span
      title={reason || status}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${getVerificationBadgeStyle(
        status,
      )}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

export const MemberTable: React.FC<MemberTableProps> = ({
  members,
  onViewCard,
  onEditMember,
  onTransferMember,
  onQuickStatusChange,
  onQuickVerifyChange,
  emptyActionLabel,
  onEmptyAction,
}) => {
  if (members.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-10 text-center space-y-3">
        <p className="text-base font-semibold text-[#0F172A] dark:text-white">
          No matching members found
        </p>
        <p className="text-sm text-[#475569] dark:text-slate-400 max-w-md mx-auto">
          Adjust your search query (Name, VIN, ID, or Phone) or LGA/Ward filters, or register a
          new member.
        </p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-5 py-2 transition-colors"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800 text-xs font-semibold text-[#475569] dark:text-slate-400">
              <th className="py-3.5 px-4">Member &amp; ID</th>
              <th className="py-3.5 px-4">Voter VIN</th>
              <th className="py-3.5 px-4">LGA &amp; Ward</th>
              <th className="py-3.5 px-4">Primary Support Group</th>
              <th className="py-3.5 px-4">Verification</th>
              <th className="py-3.5 px-4">Account Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
            {members.map((m) => (
              <tr
                key={m.id}
                className="hover:bg-[#FFF7ED]/40 dark:hover:bg-slate-800/60 transition-colors"
              >
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-[#0F172A] dark:text-white">{m.fullName}</div>
                  <div className="font-mono-id text-xs text-[#EA580C] dark:text-[#FB923C] mt-0.5">
                    {m.membershipId}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-400 tabular-nums mt-0.5">
                    {m.phone} · {m.position}
                  </div>
                </td>
                <td className="py-3.5 px-4 font-mono-id text-xs text-[#0F172A] dark:text-slate-200 whitespace-nowrap">
                  {m.voterVin}
                </td>
                <td className="py-3.5 px-4 text-[#0F172A] dark:text-slate-200">
                  <div>{m.lgaName}</div>
                  <div className="text-xs text-[#475569] dark:text-slate-400">{m.ward}</div>
                </td>
                <td className="py-3.5 px-4 text-[#0F172A] dark:text-slate-200 max-w-[200px]">
                  <span className="line-clamp-2 text-xs font-medium">{m.groupName}</span>
                </td>
                <td className="py-3.5 px-4">
                  <div className="space-y-1">
                    {onQuickVerifyChange ? (
                      <select
                        aria-label={`Verification status for ${m.fullName}`}
                        value={m.verificationStatus}
                        onChange={(e) =>
                          onQuickVerifyChange(m.id, e.target.value as VerificationStatus)
                        }
                        className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-semibold text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                      >
                        <option value="Pending Review">Pending Review</option>
                        <option value="Format Validated">Format Validated</option>
                        <option value="Verified">Verified</option>
                        <option value="Flagged Duplicate">Flagged Duplicate</option>
                      </select>
                    ) : (
                      <VerificationBadge status={m.verificationStatus} reason={m.flagReason} />
                    )}
                    {m.flagReason && (
                      <div className="text-[11px] text-[#DC2626] dark:text-red-400 max-w-[180px] leading-snug">
                        {m.flagReason}
                      </div>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  {onQuickStatusChange ? (
                    <select
                      aria-label={`Change status for ${m.fullName}`}
                      value={m.status}
                      onChange={(e) =>
                        onQuickStatusChange(m.id, e.target.value as MemberStatus)
                      }
                      className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-semibold text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                    >
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Pending Approval">Pending Approval</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  ) : (
                    <StatusBadge status={m.status} />
                  )}
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onViewCard(m)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-[#FFF7ED] dark:hover:bg-slate-800 hover:border-[#FED7AA] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-white transition-colors"
                    >
                      <IdCard className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>ID</span>
                    </button>
                    {onEditMember && (
                      <button
                        type="button"
                        onClick={() => onEditMember(m)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 transition-colors"
                        aria-label={`Edit ${m.fullName}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                    {onTransferMember && (
                      <button
                        type="button"
                        onClick={() => onTransferMember(m)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#F97316] hover:text-white px-2.5 py-1.5 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] transition-colors"
                        aria-label={`Transfer ${m.fullName}`}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>Transfer</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {members.map((m) => (
          <article
            key={m.id}
            className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="font-display font-bold text-base text-[#0F172A] dark:text-white truncate">
                  {m.fullName}
                </h4>
                <div className="font-mono-id text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                  {m.membershipId}
                </div>
              </div>
              <StatusBadge status={m.status} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <VerificationBadge status={m.verificationStatus} reason={m.flagReason} />
              <span className="font-mono-id text-xs text-[#475569] dark:text-slate-400">
                VIN: {m.voterVin}
              </span>
            </div>

            {m.flagReason && (
              <p className="text-xs text-[#DC2626] dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-2.5 py-1.5">
                {m.flagReason}
              </p>
            )}

            <div className="text-xs text-[#475569] dark:text-slate-400 space-y-1 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <div>
                <strong className="text-[#0F172A] dark:text-white">{m.position}</strong> ·{' '}
                {m.groupName}
              </div>
              <div>
                {m.lgaName} LGA · {m.ward} Ward ·{' '}
                <span className="tabular-nums">{m.phone}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onViewCard(m)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/40 border border-[#FED7AA] dark:border-orange-800 text-[#EA580C] dark:text-[#FB923C] text-xs font-semibold"
              >
                <IdCard className="w-4 h-4" />
                <span>Digital ID</span>
              </button>
              {onEditMember && (
                <button
                  type="button"
                  onClick={() => onEditMember(m)}
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
              {onTransferMember && (
                <button
                  type="button"
                  onClick={() => onTransferMember(m)}
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-white dark:bg-slate-950 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>Transfer</span>
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
