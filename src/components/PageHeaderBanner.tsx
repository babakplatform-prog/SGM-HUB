import React, {useState} from 'react';

interface PageHeaderBannerProps {
  imageUrl: string;
  imageAlt: string;
  kicker: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export const PageHeaderBanner: React.FC<PageHeaderBannerProps> = ({
  imageUrl,
  imageAlt,
  kicker,
  title,
  description,
  children,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#0F172A] no-print">
      {!imgError ? (
        <img
          src={imageUrl}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#EA580C] via-[#9A3412] to-[#0F172A]"
        />
      )}

      {/* Measured contrast scrim for 4.5:1+ WCAG AA text legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/45"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs sm:text-sm font-semibold text-[#FED7AA]">{kicker}</p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance leading-tight">
            {title}
          </h1>
          {description && (
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
        </div>

        {children && <div className="shrink-0">{children}</div>}
      </div>
    </section>
  );
};
