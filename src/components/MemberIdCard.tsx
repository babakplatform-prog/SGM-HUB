import React, {useMemo} from 'react';
import {CheckCircle2, Clock, XCircle, Printer, Download, ShieldAlert} from 'lucide-react';
import {SEED_GROUPS} from '../data/kwaraConfig';
import {readStore} from '../services/apiClient';
import type {Member, SupportGroup} from '../types';
import {ApcLogoMark, GroupAssociationLogo, resolveGroupColor} from './BrandAssets';

interface MemberIdCardProps {
  member: Member;
  group?: SupportGroup;
  showActions?: boolean;
}

export const MemberIdCard: React.FC<MemberIdCardProps> = ({
  member,
  group,
  showActions = true,
}) => {
  const resolvedGroup = useMemo(() => {
    if (group) return group;
    const storeGroups = readStore().groups;
    return (
      storeGroups.find((g) => g.id === (member.primaryGroupId || member.groupId)) ??
      SEED_GROUPS.find((g) => g.id === (member.primaryGroupId || member.groupId))
    );
  }, [group, member.primaryGroupId, member.groupId]);

  const initials = member.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 580;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 960, 580);

    ctx.fillStyle = '#F97316';
    ctx.fillRect(0, 0, 960, 128);

    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, 122, 960, 8);

    // Draw APC Emblem on Left of Card Header
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(36, 24, 72, 76);
    ctx.fillStyle = '#009A44';
    ctx.fillRect(40, 28, 21, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(61, 28, 22, 46);
    ctx.fillStyle = '#29ABE2';
    ctx.fillRect(83, 28, 21, 46);
    ctx.fillStyle = '#D4A359';
    ctx.fillRect(68, 34, 8, 24);
    ctx.fillStyle = '#DC1E25';
    ctx.fillRect(40, 74, 64, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APC', 72, 90);

    // Draw Support Group Emblem on Right of Card Header
    const grpColor = resolveGroupColor(resolvedGroup);
    const grpAcronym = (resolvedGroup?.acronym || 'SGM').slice(0, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(844, 24, 76, 76);
    ctx.strokeStyle = grpColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(844, 24, 76, 76);
    ctx.fillStyle = grpColor;
    ctx.fillRect(852, 32, 60, 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(grpAcronym, 882, 67);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('SGM OFFICIAL DIGITAL MEMBERSHIP ID', 128, 56);
    ctx.font = '17px sans-serif';
    ctx.fillText(
      'Office of the Special Adviser on Support Group Mobilization · Kwara State',
      128,
      90,
    );

    ctx.fillStyle = '#FFF7ED';
    ctx.fillRect(44, 168, 170, 200);
    ctx.strokeStyle = '#FED7AA';
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 168, 170, 200);

    ctx.fillStyle = '#EA580C';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initials || 'KW', 129, 284);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(member.fullName, 248, 202);

    ctx.fillStyle = '#EA580C';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(member.membershipId, 248, 238);

    ctx.fillStyle = '#475569';
    ctx.font = '18px sans-serif';
    ctx.fillText(`Position: ${member.position}`, 248, 280);
    ctx.fillText(`Primary Group: ${member.groupName}`, 248, 312);
    ctx.fillText(`LGA / Ward: ${member.lgaName} · ${member.ward}`, 248, 344);
    ctx.fillText(`VIN: ${member.voterVin}   |   Check: ${member.verificationStatus}`, 248, 376);
    ctx.fillText(`Issued: ${member.registeredAt}   |   Account: ${member.status}`, 248, 408);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 468, 960, 112);
    ctx.strokeStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(0, 468);
    ctx.lineTo(960, 468);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '16px sans-serif';
    ctx.fillText(
      'Patron: H.E. Mallam AbdulRahman AbdulRazaq (CON) · SA: Hon. Ibrahim Kehinde MAGAJI',
      44,
      514,
    );
    ctx.fillText(
      `${member.groupName} (${grpAcronym}) · APC Kwara State Verified Single-Group Pass`,
      44,
      542,
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${member.membershipId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const StatusIcon =
    member.status === 'Active'
      ? CheckCircle2
      : member.status === 'Pending' || member.status === 'Pending Approval'
      ? Clock
      : XCircle;

  const VerifyIcon =
    member.verificationStatus === 'Flagged Duplicate'
      ? ShieldAlert
      : member.verificationStatus === 'Verified'
      ? CheckCircle2
      : Clock;

  const verifyStyles =
    member.verificationStatus === 'Verified'
      ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
      : member.verificationStatus === 'Format Validated'
      ? 'bg-sky-50 text-[#0284C7] border-sky-200'
      : member.verificationStatus === 'Flagged Duplicate'
      ? 'bg-red-50 text-[#DC2626] border-red-200'
      : 'bg-amber-50 text-[#D97706] border-amber-200';

  return (
    <div className="space-y-4">
      <div className="print-only-card rounded-2xl overflow-hidden border border-[#FED7AA] bg-white shadow-md max-w-2xl">
        {/* Card Header Band featuring BOTH Support Group Logo & Official APC Logo */}
        <div className="bg-gradient-to-r from-[#F97316] to-[#EA580C] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-white rounded-xl p-1 shrink-0 shadow-xs">
              <ApcLogoMark className="w-8 h-8" />
            </div>
            <div className="bg-white rounded-xl p-0.5 shrink-0 shadow-xs">
              <GroupAssociationLogo
                group={resolvedGroup}
                fallbackName={member.groupName}
                className="w-8 h-8"
              />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base tracking-tight truncate">
                SGM Official Digital Membership Card
              </div>
              <div className="text-[11px] sm:text-xs text-orange-50 truncate">
                {member.groupName} · APC Kwara State
              </div>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold shrink-0 bg-white ${
              member.status === 'Active'
                ? 'text-[#16A34A] border-emerald-200'
                : member.status === 'Pending' || member.status === 'Pending Approval'
                ? 'text-[#D97706] border-amber-200'
                : 'text-[#DC2626] border-red-200'
            }`}
          >
            <StatusIcon className="w-3.5 h-3.5" />
            <span>{member.status}</span>
          </span>
        </div>

        {/* Card Body */}
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-5 items-start">
          <div className="flex sm:flex-col items-center gap-4 sm:gap-3">
            {member.photoUrl ? (
              <img
                src={member.photoUrl}
                alt={member.fullName}
                className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl object-cover border border-[#FED7AA]"
              />
            ) : (
              <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center">
                <span className="font-display text-2xl font-extrabold text-[#EA580C]">
                  {initials || 'KW'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 sm:flex-col sm:items-center">
              <svg
                viewBox="0 0 36 36"
                className="w-12 h-12 text-[#0F172A] border border-[#E2E8F0] rounded-lg p-1 bg-[#F8FAFC]"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="10" height="10" fill="currentColor" />
                <rect x="23" y="3" width="10" height="10" fill="currentColor" />
                <rect x="3" y="23" width="10" height="10" fill="currentColor" />
                <rect x="16" y="6" width="4" height="4" fill="#F97316" />
                <rect x="16" y="16" width="6" height="6" fill="currentColor" />
                <rect x="25" y="18" width="6" height="4" fill="#F97316" />
                <rect x="17" y="26" width="5" height="6" fill="currentColor" />
                <rect x="26" y="26" width="6" height="6" fill="currentColor" />
              </svg>
              <span className="text-[11px] font-medium text-[#475569]">Single-Group ID</span>
            </div>
          </div>

          <div className="space-y-4 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[#475569]">Membership ID</div>
                <div className="font-mono-id text-lg sm:text-xl font-bold text-[#EA580C] tracking-tight">
                  {member.membershipId}
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs font-medium text-[#475569]">Voter&apos;s VIN</div>
                <div className="font-mono-id text-xs font-semibold text-[#0F172A]">
                  {member.voterVin}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-extrabold text-[#0F172A] leading-snug">
                {member.fullName}
              </h3>
              <p className="text-sm font-semibold text-[#475569] mt-0.5">{member.position}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0] text-sm">
              <div>
                <div className="text-xs text-[#475569]">Primary Support Group</div>
                <div className="font-semibold text-[#0F172A]">{member.groupName}</div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">LGA &amp; Ward</div>
                <div className="font-semibold text-[#0F172A]">
                  {member.lgaName} · {member.ward}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Phone Number</div>
                <div className="font-medium text-[#0F172A] tabular-nums">{member.phone}</div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Issued Date</div>
                <div className="font-medium text-[#0F172A] tabular-nums">
                  {member.registeredAt}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer with Dual Emblem Seal */}
        <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <div className="flex items-center gap-2">
            <ApcLogoMark className="w-5 h-5 shrink-0" />
            <GroupAssociationLogo
              group={resolvedGroup}
              fallbackName={member.groupName}
              className="w-5 h-5 shrink-0"
            />
            <span>
              SGM Registry · {resolvedGroup?.acronym || 'Group'} &amp; APC Verified
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded border ${verifyStyles}`}
          >
            <VerifyIcon className="w-3 h-3" />
            <span>{member.verificationStatus}</span>
          </span>
        </div>
      </div>

      {showActions && (
        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print ID Card</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#FED7AA]/40 text-[#EA580C] dark:text-[#FB923C] text-sm font-semibold px-4 py-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Save Card Image (PNG)</span>
          </button>
        </div>
      )}
    </div>
  );
};
