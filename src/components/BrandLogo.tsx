import React from 'react';
import { CarrierId } from '../types';

const LOGO_MARK_SRC = '/src/assets/images/tuniforms_logo_mark_1798706294410.jpg';

export function BrandLogoMark({ size = 28 }: { size?: number }) {
  const [failed, setFailed] = React.useState(false);

  if (failed) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 rounded-lg"
      >
        <rect width="32" height="32" rx="8" fill="#1D4ED8" />
        <path d="M9 10h14v3h-5.5v10h-3V13H9v-3z" fill="#FFFFFF" />
        <path
          d="M11 20.5l4 4L23.5 16"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex items-center justify-center rounded-lg overflow-hidden shrink-0 bg-[#1D4ED8]"
    >
      <img
        src={LOGO_MARK_SRC}
        alt="TuniForms logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.42]"
      />
    </span>
  );
}

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 ${className}`}
    >
      <BrandLogoMark size={28} />
      <span>TuniForms</span>
    </span>
  );
}

export function CarrierEmblem({ carrier, size = 40 }: { carrier: CarrierId; size?: number }) {
  if (carrier === 'tunisie_telecom') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#0066B3" />
        <path
          d="M11 14h18M15 14v13M25 14v13"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (carrier === 'orange') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#E8590C" />
        <circle cx="20" cy="20" r="8" stroke="#FFFFFF" strokeWidth="3.2" />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill="#DC2626" />
      <circle cx="15" cy="20" r="4.5" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="25" cy="20" r="4.5" stroke="#FFFFFF" strokeWidth="2.8" />
    </svg>
  );
}

export function EditorialImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-blue-50 text-slate-600 p-6 ${className}`}
      >
        <span className="font-display text-sm font-medium text-center">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
