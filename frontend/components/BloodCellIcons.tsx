"use client";

import React from "react";

export function RbcClusterIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="rgba(244, 63, 94, 0.14)" stroke="rgba(244, 63, 94, 0.35)" strokeWidth="1.2" />
      <path
        d="M22 10.5C22 10.5 14.5 18.8 14.5 24.3C14.5 28.5 17.9 31.8 22 31.8C26.1 31.8 29.5 28.5 29.5 24.3C29.5 18.8 22 10.5 22 10.5Z"
        fill="url(#kpiSampleGrad)"
      />
      <ellipse cx="20.2" cy="24.5" rx="2.3" ry="3.4" transform="rotate(-14 20.2 24.5)" fill="rgba(255,255,255,0.22)" />
      <defs>
        <linearGradient id="kpiSampleGrad" x1="15" y1="11" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FB7185" />
          <stop offset="1" stopColor="#BE123C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TotalCellsIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="rgba(168, 85, 247, 0.14)" stroke="rgba(168, 85, 247, 0.38)" strokeWidth="1.2" />
      <circle cx="19" cy="20" r="6.8" fill="url(#kpiPurpleCell)" />
      <circle cx="27.5" cy="25.5" r="4.8" fill="#C084FC" fillOpacity="0.85" />
      <circle cx="27.5" cy="15.5" r="2.8" fill="#E879F9" fillOpacity="0.85" />
      <circle cx="18.2" cy="19.2" r="2.5" fill="rgba(15, 23, 42, 0.45)" />
      <defs>
        <linearGradient id="kpiPurpleCell" x1="12" y1="13" x2="26" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C084FC" />
          <stop offset="1" stopColor="#7E22CE" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ErythrocyteDiscIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="rgba(220, 53, 69, 0.16)" stroke="rgba(220, 53, 69, 0.42)" strokeWidth="1.2" />
      <ellipse cx="22" cy="22" rx="11.5" ry="10.2" transform="rotate(-15 22 22)" fill="url(#kpiRbcGrad)" />
      <ellipse cx="22" cy="22" rx="5.2" ry="4.4" transform="rotate(-15 22 22)" fill="#4C0519" fillOpacity="0.65" />
      <defs>
        <radialGradient id="kpiRbcGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(19 19) rotate(45) scale(16)">
          <stop stopColor="#F87171" />
          <stop offset="0.6" stopColor="#DC3545" />
          <stop offset="1" stopColor="#881337" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function LeukocyteCellIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="rgba(59, 130, 246, 0.16)" stroke="rgba(59, 130, 246, 0.42)" strokeWidth="1.2" />
      <path
        d="M22 10L24.6 13.3L28.8 12.2L29.1 16.4L33.2 18.2L30.8 21.8L33.4 25.4L29.4 27.3L29.1 31.6L24.9 30.6L22 34L19.1 30.6L14.9 31.6L14.6 27.3L10.6 25.4L13.2 21.8L10.8 18.2L14.9 16.4L15.2 12.2L19.4 13.3L22 10Z"
        fill="url(#kpiWbcGrad)"
      />
      <circle cx="20.5" cy="21" r="3.2" fill="rgba(239, 246, 255, 0.65)" />
      <circle cx="25" cy="23.5" r="2.4" fill="rgba(219, 234, 254, 0.55)" />
      <defs>
        <radialGradient id="kpiWbcGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(22 22) scale(13)">
          <stop stopColor="#93C5FD" />
          <stop offset="1" stopColor="#1D4ED8" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function PlateletClusterIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="rgba(245, 158, 11, 0.15)" stroke="rgba(245, 158, 11, 0.42)" strokeWidth="1.2" />
      <circle cx="17.5" cy="19.5" r="4.5" fill="#FBBF24" />
      <circle cx="26.5" cy="17.5" r="3.4" fill="#F59E0B" />
      <circle cx="24" cy="26.5" r="4.2" fill="#FDBA74" />
      <circle cx="16" cy="27.5" r="2.1" fill="#F59E0B" />
      <circle cx="29" cy="24" r="1.8" fill="#FDE68A" />
    </svg>
  );
}

export function Sparkline({
  values,
  stroke,
  id,
}: {
  values: number[];
  stroke: string;
  id: string;
}) {
  const safe = values.length >= 2 ? values : [0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const w = 72;
  const h = 26;

  const points = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${points.join(" L ")}`;
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${id})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CircularGauge({
  percentage,
  label,
  valueText,
  color,
}: {
  percentage: number | null;
  label: string;
  valueText: string;
  color: string;
}) {
  const pct = percentage === null ? 0 : Math.min(100, Math.max(0, percentage));
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-[74px] h-[74px] flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="6"
          />
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 700ms ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold font-mono text-white tabular-nums">{valueText}</span>
        </div>
      </div>
      <span className="text-[11px] text-slate-400 mt-1.5 leading-tight">{label}</span>
    </div>
  );
}

