import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Printer,
  Download,
  ShieldAlert,
  QrCode,
  ExternalLink,
  Copy,
  Check,
  X,
} from 'lucide-react';
import {SEED_GROUPS} from '../data/kwaraConfig';
import {readStore} from '../services/apiClient';
import {getMemberVerificationUrl} from '../services/memberVerification';
import type {Member, SupportGroup} from '../types';
import {ApcLogoMark, GroupAssociationLogo, resolveGroupColor} from './BrandAssets';

interface MemberIdCardProps {
  member: Member;
  group?: SupportGroup;
  showActions?: boolean;
  onOpenVerification?: (membershipId: string) => void;
}

export const MemberIdCard: React.FC<MemberIdCardProps> = ({
  member,
  group,
  showActions = true,
  onOpenVerification,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const resolvedGroup = useMemo(() => {
    if (group) return group;
    const storeGroups = readStore().groups;
    return (
      storeGroups.find((g) => g.id === (member.primaryGroupId || member.groupId)) ??
      SEED_GROUPS.find((g) => g.id === (member.primaryGroupId || member.groupId))
    );
  }, [group, member.primaryGroupId, member.groupId]);

  const verificationUrl = useMemo(
    () => getMemberVerificationUrl(member.membershipId),
    [member.membershipId],
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verificationUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const initials = member.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleCopyVerificationLink = async () => {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleDownloadQrOnly = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${member.membershipId}-QR.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadCard = async () => {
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
    ctx.font = 'bold 30px sans-serif';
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

    try {
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, verificationUrl, {
        width: 150,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {dark: '#0F172A', light: '#FFFFFF'},
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(762, 272, 162, 184);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.strokeRect(762, 272, 162, 184);
      ctx.drawImage(qrCanvas, 768, 278, 150, 150);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN TO VERIFY', 843, 446);
      ctx.textAlign = 'left';
    } catch {
      // Ignore QR canvas fallback
    }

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
        <div className="bg-gradient-to-r from-[#F97316] to-[#EA580C] px-4 sm:px-5 py-3.5 sm:py-4 text-white flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div className="bg-white rounded-xl p-1 shrink-0 shadow-xs">
              <ApcLogoMark className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div className="bg-white rounded-xl p-0.5 shrink-0 shadow-xs">
              <GroupAssociationLogo
                group={resolvedGroup}
                fallbackName={member.groupName}
                className="w-7 h-7 sm:w-8 sm:h-8"
              />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-xs sm:text-base tracking-tight leading-snug">
                SGM Digital Membership ID
              </div>
              <div className="text-[11px] sm:text-xs text-orange-50 truncate">
                {member.groupName} · APC Kwara State
              </div>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold shrink-0 bg-white ${
              member.status === 'Active'
                ? 'text-[#16A34A] border-emerald-200'
                : member.status === 'Pending' || member.status === 'Pending Approval'
                ? 'text-[#D97706] border-amber-200'
                : 'text-[#DC2626] border-red-200'
            }`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{member.status}</span>
          </span>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-[128px_1fr] gap-4 sm:gap-5 items-start">
          <div className="flex sm:flex-col items-center justify-between sm:justify-start gap-3 sm:gap-3">
            {member.photoUrl ? (
              <img
                src={member.photoUrl}
                alt={member.fullName}
                className="w-22 h-26 sm:w-28 sm:h-32 rounded-xl object-cover border border-[#FED7AA]"
              />
            ) : (
              <div className="w-22 h-26 sm:w-28 sm:h-32 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-center justify-center">
                <span className="font-display text-2xl font-extrabold text-[#EA580C]">
                  {initials || 'KW'}
                </span>
              </div>
            )}

            {/* Live Scannable QR Code linking to Public Verification Page */}
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              title="Tap to enlarge QR code for instant scanning"
              className="group flex flex-col items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#F97316] hover:bg-[#FFF7ED] p-2 transition-colors"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Verification Code for ${member.membershipId}`}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded bg-white p-0.5"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded bg-white flex items-center justify-center">
                  <QrCode className="w-8 h-8 text-[#0F172A]" />
                </div>
              )}
              <span className="text-[10px] font-bold text-[#EA580C] group-hover:underline">
                Scan to Verify
              </span>
            </button>
          </div>

          <div className="space-y-3.5 sm:space-y-4 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#475569]">Membership ID</div>
                <div className="font-mono-id text-base sm:text-xl font-bold text-[#EA580C] tracking-tight break-all">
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
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] leading-snug">
                {member.fullName}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-[#475569] mt-0.5">
                {member.position}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0] text-sm">
              <div>
                <div className="text-xs text-[#475569]">Primary Support Group</div>
                <div className="font-semibold text-[#0F172A] text-xs sm:text-sm">
                  {member.groupName}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">LGA &amp; Ward</div>
                <div className="font-semibold text-[#0F172A] text-xs sm:text-sm">
                  {member.lgaName} · {member.ward}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Phone Number</div>
                <div className="font-medium text-[#0F172A] text-xs sm:text-sm tabular-nums">
                  {member.phone}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Issued Date</div>
                <div className="font-medium text-[#0F172A] text-xs sm:text-sm tabular-nums">
                  {member.registeredAt}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer with Dual Emblem Seal */}
        <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <div className="flex items-center gap-2 min-w-0">
            <ApcLogoMark className="w-5 h-5 shrink-0" />
            <GroupAssociationLogo
              group={resolvedGroup}
              fallbackName={member.groupName}
              className="w-5 h-5 shrink-0"
            />
            <span className="truncate">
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
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 no-print">
          <motion.button
            type="button"
            whileTap={{scale: 0.97}}
            onClick={() => setShowQrModal(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-4 py-2 transition-colors shadow-xs"
          >
            <QrCode className="w-4 h-4" />
            <span>Scan QR Pass</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{scale: 0.97}}
            onClick={() => window.print()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print ID Card</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{scale: 0.97}}
            onClick={() => void handleDownloadCard()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#FED7AA]/40 text-[#EA580C] dark:text-[#FB923C] text-sm font-semibold px-4 py-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Save Card Image (PNG)</span>
          </motion.button>
        </div>
      )}

      {/* Enlarged Instant QR Scan & Public Verification Modal */}
      <AnimatePresence>
        {showQrModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-pass-modal-title"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-4 no-print"
          >
            <motion.div
              initial={{opacity: 0, y: 24, scale: 0.97}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 20, scale: 0.97}}
              transition={{duration: 0.22}}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[92dvh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    id="qr-pass-modal-title"
                    className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white"
                  >
                    Instant QR Verification Pass
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                    Point any smartphone camera at this code to open the public verification record.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  aria-label="Close QR modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/70 dark:bg-slate-950 p-4 sm:p-5 flex flex-col items-center text-center space-y-3">
                <div className="bg-white p-3 rounded-2xl border border-[#E2E8F0] shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Public Verification QR for ${member.fullName}`}
                      className="w-48 h-48 sm:w-56 sm:h-56"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center">
                      <QrCode className="w-16 h-16 text-[#0F172A]" />
                    </div>
                  )}
                </div>

                <div>
                  <div className="font-display font-extrabold text-base text-[#0F172A] dark:text-white">
                    {member.fullName}
                  </div>
                  <div className="font-mono-id text-xs font-bold text-[#EA580C] dark:text-[#FB923C] mt-0.5 break-all">
                    {member.membershipId}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                    {member.groupName} · {member.ward}, {member.lgaName}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="font-mono-id text-[11px] text-[#475569] dark:text-slate-300 truncate">
                  {verificationUrl}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyVerificationLink()}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white hover:border-[#F97316]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQrOnly}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white px-3.5 py-2"
                >
                  <Download className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Download QR PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowQrModal(false);
                    if (onOpenVerification) {
                      onOpenVerification(member.membershipId);
                    } else {
                      window.location.hash = `verify?verify=${encodeURIComponent(member.membershipId)}`;
                    }
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold px-3.5 py-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Public Verification</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
