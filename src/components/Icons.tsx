import type { ReactElement } from 'react';
import type { AqiBandIcon } from '../types/index.ts';

/** Props for inline SVG icon components. */
export interface IconProps {
  className?: string;
}

/**
 * Renders the semantic icon paired with each CPCB AQI band so risk is never shown by color alone.
 *
 * @param props - Icon type and optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function AqiBandRiskIcon({
  icon,
  className = 'w-5 h-5 shrink-0',
}: {
  icon: AqiBandIcon;
  className?: string;
}): ReactElement {
  switch (icon) {
    case 'leaf':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 21c7 0 14-5 14-14V4h-3C7 4 3 9 3 16c0 2 .7 3.7 2 5Zm0 0 8-8"
          />
        </svg>
      );
    case 'check':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'alert':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v4m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
          />
        </svg>
      );
    case 'mask':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 10c0-1.1.9-2 2-2h12a2 2 0 0 1 2 2v3a7 7 0 0 1-14 0v-3Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 11H2m20 0h-2M9 12h6" />
        </svg>
      );
    case 'shield':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3 4 7v5c0 5 3.5 8.7 8 10 4.5-1.3 8-5 8-10V7l-8-4Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
        </svg>
      );
    case 'hazard':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <polygon
            strokeLinecap="round"
            strokeLinejoin="round"
            points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
        </svg>
      );
  }
}

/**
 * Location crosshair SVG icon.
 *
 * @param props - Optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function LocationIcon({ className = 'w-4 h-4 shrink-0' }: IconProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path strokeLinecap="round" d="M12 2v3m0 14v3M2 12h3m14 0h3" />
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}

/**
 * Sun SVG icon for light theme toggle.
 *
 * @param props - Optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function SunIcon({ className = 'w-4 h-4 shrink-0' }: IconProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path
        strokeLinecap="round"
        d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"
      />
    </svg>
  );
}

/**
 * Moon SVG icon for dark theme toggle.
 *
 * @param props - Optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function MoonIcon({ className = 'w-4 h-4 shrink-0' }: IconProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
      />
    </svg>
  );
}

/**
 * External link arrow SVG icon.
 *
 * @param props - Optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function ExternalLinkIcon({ className = 'w-3.5 h-3.5 shrink-0' }: IconProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6m4-3h6v6m-11 5L21 3"
      />
    </svg>
  );
}

/**
 * Send arrow SVG icon for chat submission.
 *
 * @param props - Optional sizing class.
 * @returns Decorative inline SVG element.
 */
export function SendIcon({ className = 'w-4 h-4 shrink-0' }: IconProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m22 2-7 20-4-9-9-4 20-7Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2 11 13" />
    </svg>
  );
}
