"use client";

import React from "react";

export function BrandMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="crimsonDrop" x1="10" y1="4" x2="34" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F04758" />
          <stop offset="55%" stopColor="#DC3545" />
          <stop offset="100%" stopColor="#8F1426" />
        </linearGradient>
        <radialGradient id="rbcCore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.35" />
          <stop offset="65%" stopColor="#DC3545" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#080F1C" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Outer precision ring */}
      <circle cx="22" cy="22" r="20" stroke="rgba(220, 53, 69, 0.28)" strokeWidth="1.2" strokeDasharray="3 3" />
      {/* Blood droplet silhouette */}
      <path
        d="M22 5.5C22 5.5 11.5 17.5 11.5 25.2C11.5 31.1 16.2 35.8 22 35.8C27.8 35.8 32.5 31.1 32.5 25.2C32.5 17.5 22 5.5 22 5.5Z"
        fill="url(#crimsonDrop)"
      />
      {/* Biconcave erythrocyte highlight */}
      <ellipse cx="22" cy="25.5" rx="6.5" ry="6.2" fill="url(#rbcCore)" />
      {/* Microscope crosshair reticle */}
      <circle cx="22" cy="25.5" r="4.5" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" />
      <line x1="22" y1="19" x2="22" y2="22.2" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="22" y1="28.8" x2="22" y2="32" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="15.5" y1="25.5" x2="18.7" y2="25.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="25.3" y1="25.5" x2="28.5" y2="25.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function ErythrocyteBackdrop() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-45"
      viewBox="0 0 900 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cellGlow1" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#DC3545" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#A91D32" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#080F1C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cellBiconcave" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#080F1C" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#A91D32" stopOpacity="0.35" />
          <stop offset="85%" stopColor="#DC3545" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#DC3545" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ambient crimson glow */}
      <circle cx="710" cy="140" r="190" fill="url(#cellGlow1)" />
      {/* Scientific reticle rings */}
      <circle cx="710" cy="145" r="115" stroke="rgba(220,53,69,0.14)" strokeWidth="1" fill="none" />
      <circle cx="710" cy="145" r="78" stroke="rgba(148,163,184,0.12)" strokeWidth="1" strokeDasharray="4 4" fill="none" />
      <line x1="570" y1="145" x2="850" y2="145" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
      <line x1="710" y1="20" x2="710" y2="270" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
      {/* Subtle biconcave RBC illustrations */}
      <g transform="translate(650, 95) rotate(-14)">
        <ellipse cx="0" cy="0" rx="46" ry="38" fill="url(#cellBiconcave)" stroke="rgba(220,53,69,0.3)" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="20" ry="16" fill="rgba(8,15,28,0.45)" />
      </g>
      <g transform="translate(775, 190) rotate(18)">
        <ellipse cx="0" cy="0" rx="34" ry="29" fill="url(#cellBiconcave)" stroke="rgba(220,53,69,0.24)" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="14" ry="11" fill="rgba(8,15,28,0.4)" />
      </g>
      <g transform="translate(595, 225) rotate(8)">
        <ellipse cx="0" cy="0" rx="24" ry="20" fill="url(#cellBiconcave)" stroke="rgba(220,53,69,0.2)" strokeWidth="1" />
      </g>
      {/* Subtle leukocyte silhouette */}
      <g transform="translate(765, 82)">
        <circle cx="0" cy="0" r="22" fill="rgba(129, 140, 248, 0.1)" stroke="rgba(129, 140, 248, 0.28)" strokeWidth="1" />
        <circle cx="-4" cy="-2" r="8" fill="rgba(129, 140, 248, 0.2)" />
        <circle cx="5" cy="4" r="6" fill="rgba(129, 140, 248, 0.18)" />
      </g>
    </svg>
  );
}

