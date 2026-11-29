import {
  CPCB_GOOD_MAX,
  CPCB_MODERATE_MAX,
  CPCB_POOR_MAX,
  CPCB_SATISFACTORY_MAX,
  CPCB_VERY_POOR_MAX,
  MAX_AQI,
  MIN_AQI,
} from '../constants.ts';
import type { AqiBandId, AqiBandMeta } from '../types/index.ts';

/** Metadata for all six CPCB Air Quality Index bands with WCAG AA contrast pairs. */
export const AQI_BANDS: Record<AqiBandId, AqiBandMeta> = {
  good: {
    id: 'good',
    min: MIN_AQI,
    max: CPCB_GOOD_MAX,
    icon: 'leaf',
    badgeClass: 'bg-emerald-800 text-white dark:bg-emerald-300 dark:text-emerald-950',
    surfaceClass: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    borderClass: 'border-emerald-300 dark:border-emerald-800',
  },
  satisfactory: {
    id: 'satisfactory',
    min: CPCB_GOOD_MAX + 1,
    max: CPCB_SATISFACTORY_MAX,
    icon: 'check',
    badgeClass: 'bg-teal-800 text-white dark:bg-teal-300 dark:text-teal-950',
    surfaceClass: 'bg-teal-50/80 dark:bg-teal-950/40',
    borderClass: 'border-teal-300 dark:border-teal-800',
  },
  moderate: {
    id: 'moderate',
    min: CPCB_SATISFACTORY_MAX + 1,
    max: CPCB_MODERATE_MAX,
    icon: 'alert',
    badgeClass: 'bg-amber-800 text-white dark:bg-amber-300 dark:text-amber-950',
    surfaceClass: 'bg-amber-50/80 dark:bg-amber-950/40',
    borderClass: 'border-amber-300 dark:border-amber-800',
  },
  poor: {
    id: 'poor',
    min: CPCB_MODERATE_MAX + 1,
    max: CPCB_POOR_MAX,
    icon: 'mask',
    badgeClass: 'bg-orange-800 text-white dark:bg-orange-300 dark:text-orange-950',
    surfaceClass: 'bg-orange-50/80 dark:bg-orange-950/40',
    borderClass: 'border-orange-300 dark:border-orange-800',
  },
  very_poor: {
    id: 'very_poor',
    min: CPCB_POOR_MAX + 1,
    max: CPCB_VERY_POOR_MAX,
    icon: 'shield',
    badgeClass: 'bg-rose-800 text-white dark:bg-rose-300 dark:text-rose-950',
    surfaceClass: 'bg-rose-50/80 dark:bg-rose-950/40',
    borderClass: 'border-rose-300 dark:border-rose-800',
  },
  severe: {
    id: 'severe',
    min: CPCB_VERY_POOR_MAX + 1,
    max: MAX_AQI,
    icon: 'hazard',
    badgeClass: 'bg-red-900 text-white dark:bg-red-300 dark:text-red-950',
    surfaceClass: 'bg-red-50/80 dark:bg-red-950/40',
    borderClass: 'border-red-300 dark:border-red-800',
  },
};

/**
 * Normalizes a numeric AQI value into a safe non-negative integer.
 *
 * @param rawAqi - Candidate AQI reading.
 * @returns Rounded non-negative integer (`0` when `NaN` or negative).
 */
export function normalizeAqiValue(rawAqi: number): number {
  if (!Number.isFinite(rawAqi) || rawAqi < MIN_AQI) {
    return MIN_AQI;
  }
  return Math.round(rawAqi);
}

/**
 * Maps any AQI reading onto its official Indian CPCB risk band.
 *
 * @param rawAqi - Raw numeric AQI value.
 * @returns CPCB band metadata including icon and accessible contrast classes.
 */
export function getAqiBand(rawAqi: number): AqiBandMeta {
  const aqi = normalizeAqiValue(rawAqi);
  if (aqi <= CPCB_GOOD_MAX) {
    return AQI_BANDS.good;
  }
  if (aqi <= CPCB_SATISFACTORY_MAX) {
    return AQI_BANDS.satisfactory;
  }
  if (aqi <= CPCB_MODERATE_MAX) {
    return AQI_BANDS.moderate;
  }
  if (aqi <= CPCB_POOR_MAX) {
    return AQI_BANDS.poor;
  }
  if (aqi <= CPCB_VERY_POOR_MAX) {
    return AQI_BANDS.very_poor;
  }
  return AQI_BANDS.severe;
}
