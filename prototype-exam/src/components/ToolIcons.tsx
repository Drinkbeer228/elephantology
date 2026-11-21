import React from 'react';
import type { ToolId, TreatType } from '../game/clinicEngine';

export function ToolIllustration({
  toolId,
  className = 'w-8 h-8',
}: {
  toolId: ToolId;
  className?: string;
}) {
  if (toolId === 'hands') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        {/* Soft observational palm & botanical sight arc */}
        <path
          d="M8.5 18.5C8.5 15.2 10.6 13 13 13V9.5C13 8.4 13.8 7.5 14.9 7.5C16 7.5 16.8 8.4 16.8 9.5V14.2V7.8C16.8 6.7 17.7 5.8 18.8 5.8C19.9 5.8 20.8 6.7 20.8 7.8V14.2V9C20.8 7.9 21.6 7 22.7 7C23.8 7 24.6 7.9 24.6 9V15.4V12.2C24.6 11.2 25.4 10.4 26.4 10.4C27.4 10.4 28.2 11.2 28.2 12.2V21.5C28.2 26.4 24.5 30 19.6 30H16.2C12 30 8.5 26.5 8.5 22.1V18.5Z"
          fill="#EDE8DC"
          stroke="#1E293B"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 16.2C14.8 15.5 17 15.6 18.8 16.4"
          stroke="#5E7A65"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="29.2" cy="7.2" r="2.1" stroke="#5E7A65" strokeWidth="1.4" />
        <path d="M26 7.2H27.1M31.3 7.2H32.5" stroke="#5E7A65" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  if (toolId === 'thermal') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        {/* Field IR Pyrometer */}
        <path
          d="M8 12.5C8 10.8 9.3 9.5 11 9.5H23.5C25.2 9.5 26.5 10.8 26.5 12.5V15.5C26.5 17.2 25.2 18.5 23.5 18.5H17.2L14.5 28.2C14.2 29.2 13.3 29.8 12.2 29.8H10.5C9.2 29.8 8.3 28.6 8.6 27.3L10.8 18.5H11C9.3 18.5 8 17.2 8 15.5V12.5Z"
          fill="#EDE8DC"
          stroke="#1E293B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="11.2" y="12.2" width="7.2" height="3.6" rx="1" fill="#E5ECE6" stroke="#3E5A46" strokeWidth="1.2" />
        <path d="M26.5 14H28.8" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        {/* Thermal waves */}
        <path d="M30.4 10.8C31.7 12.4 31.7 15.6 30.4 17.2" stroke="#B27528" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M32.8 8.8C34.6 11.4 34.6 16.6 32.8 19.2" stroke="#B64F3E" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (toolId === 'hoof_pick') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        {/* Wooden handle */}
        <path
          d="M8.4 26.8L17.2 18L20.4 21.2L11.6 30C10.7 30.9 9.3 30.9 8.4 30C7.5 29.1 7.5 27.7 8.4 26.8Z"
          fill="#D9C5A3"
          stroke="#1E293B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Steel hoof pick hook & probe */}
        <path
          d="M18.8 19.6L26.2 12.2C27.5 10.9 27.7 8.9 26.5 7.7C25.3 6.5 23.4 6.6 22.1 7.9L20.5 9.5"
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 22.2L16.2 25.4"
          stroke="#5E7A65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Secondary fine measuring probe */}
        <path
          d="M15 14.5L23.5 6"
          stroke="#5E7A65"
          strokeWidth="1.3"
          strokeDasharray="2 2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // swab — Ecolaboratory glass test tube & cotton applicator
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      {/* Glass vial */}
      <path
        d="M13.2 8.2H22.8V23.8C22.8 26.5 20.6 28.7 18 28.7C15.4 28.7 13.2 26.5 13.2 23.8V8.2Z"
        fill="#FAF8F3"
        stroke="#1E293B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M11.6 8.2H24.4" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      {/* Sample buffer fluid */}
      <path
        d="M13.8 20.2H22.2V23.6C22.2 26 20.3 28 18 28C15.7 28 13.8 26 13.8 23.6V20.2Z"
        fill="#D6E4D8"
      />
      {/* Swab stick inside */}
      <path d="M18 5V22.8" stroke="#5E7A65" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="18" cy="24" rx="2.1" ry="2.7" fill="#FAF8F3" stroke="#3E5A46" strokeWidth="1.3" />
      {/* Graduation lines */}
      <path d="M20 13H22.2M20 16.5H22.2" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function TreatIcon({
  treat,
  className = 'w-5 h-5',
}: {
  treat: TreatType;
  className?: string;
}) {
  if (treat === 'apple') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M14 9.2C11.6 7.8 7.5 9.2 7 13.8C6.5 18.6 9.8 23.2 12.6 23.2C13.5 23.2 13.8 22.6 14 22.6C14.2 22.6 14.5 23.2 15.4 23.2C18.2 23.2 21.5 18.6 21 13.8C20.5 9.2 16.4 7.8 14 9.2Z"
          fill="#C96A53"
          stroke="#1E293B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M14 9.2C14.1 7.2 15.1 5.6 16.5 4.8" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M14.2 7.5C12.2 5.4 9.7 5.5 9.4 7.2C11 8.1 12.7 8.1 14.2 7.5Z"
          fill="#6C8C73"
          stroke="#1E293B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M6 22C10.5 17.5 15.5 12.5 21.5 6.5" stroke="#5D4A3A" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M11.5 16.5C8.6 15.6 7.5 13 8.8 11C11.2 11.4 12.6 13.8 11.5 16.5Z"
        fill="#6E8E75"
        stroke="#1E293B"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M16 12C18.8 12.6 21.2 11.4 21.8 9C19.5 8.4 17.1 9.5 16 12Z"
        fill="#6E8E75"
        stroke="#1E293B"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 13.5C16.2 15.6 16.2 18.2 14.2 19.6C12.6 17.8 12.8 15.2 14.5 13.5Z"
        fill="#89A68F"
        stroke="#1E293B"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldClinicCrest({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <circle cx="28" cy="28" r="25.5" fill="#FAF8F3" stroke="#5E7A65" strokeWidth="1.4" />
      <circle cx="28" cy="28" r="21.5" stroke="#D8D1C3" strokeWidth="1" strokeDasharray="3 3" />
      {/* Botanical olive/willow sprigs */}
      <path
        d="M13 33C11.5 26 14 19 20 15.5"
        stroke="#5E7A65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M43 33C44.5 26 42 19 36 15.5"
        stroke="#5E7A65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Stylized Asian elephant head silhouette */}
      <path
        d="M21 26.5C21 21.8 24.1 18.5 28 18.5C31.9 18.5 35 21.8 35 26.5C35 29.4 33.4 31.8 31.4 32.8C30.4 33.3 29.8 34.4 29.8 35.8C29.8 37.8 31 39 32.3 38.6"
        stroke="#1E293B"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ears */}
      <path
        d="M21.2 22.8C17.8 22.4 16.4 25.3 17.5 28.6C18.2 30.7 20 31.3 21.6 30.4"
        fill="#E5ECE6"
        stroke="#1E293B"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M34.8 22.8C38.2 22.4 39.6 25.3 38.5 28.6C37.8 30.7 36 31.3 34.4 30.4"
        fill="#E5ECE6"
        stroke="#1E293B"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="25.8" r="1.1" fill="#1E293B" />
      <circle cx="30.5" cy="25.8" r="1.1" fill="#1E293B" />
      {/* Subtle botanical cross below */}
      <path d="M28 41.5V45.5M26 43.5H30" stroke="#5E7A65" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function UtilityIcon({
  kind,
  className = 'w-4 h-4',
}: {
  kind: 'sound-on' | 'sound-off' | 'pause' | 'restart';
  className?: string;
}) {
  if (kind === 'sound-on') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M5 9.5H9L14 5.5V18.5L9 14.5H5V9.5Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M17.2 9.2C18.4 10.6 18.4 13.4 17.2 14.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M19.8 6.8C22 9.6 22 14.4 19.8 17.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'sound-off') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M5 9.5H9L14 5.5V18.5L9 14.5H5V9.5Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M17.5 9.5L21.5 14.5M21.5 9.5L17.5 14.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'pause') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="6.5" y="5.5" width="3.5" height="13" rx="1" stroke="currentColor" strokeWidth="1.7" />
        <rect x="14" y="5.5" width="3.5" height="13" rx="1" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.5 12A6.5 6.5 0 1 1 7.4 16.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M5.5 7.5V12H10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
