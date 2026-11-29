import { useState, type ReactElement } from 'react';
import {
  CITY_MAX_LENGTH,
  GEOLOCATION_MAX_AGE_MS,
  GEOLOCATION_TIMEOUT_MS,
} from '../../constants.ts';
import type { TranslationBundle } from '../../i18n/index.ts';
import { validateCoordinates } from '../../lib/validation.ts';
import type { Coordinates } from '../../types/index.ts';
import { LocationIcon } from '../Icons.tsx';

/** Props for the city entry and browser geolocation controls. */
export interface LocationFieldsProps {
  city: string;
  cityError: string | null;
  isLoading: boolean;
  t: TranslationBundle;
  onCityChange: (nextCity: string) => void;
  onLocationSelected: (cityLabel: string, coordinates: Coordinates) => void;
}

function requestBrowserLocation(
  t: TranslationBundle,
  setIsLocating: (value: boolean) => void,
  setGeoError: (value: string | null) => void,
  onLocationSelected: (cityLabel: string, coordinates: Coordinates) => void,
): void {
  setGeoError(null);
  const geolocation = navigator.geolocation as Geolocation | undefined;
  if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
    setGeoError(t.locationUnsupported);
    return;
  }
  setIsLocating(true);
  geolocation.getCurrentPosition(
    (position) => {
      setIsLocating(false);
      const check = validateCoordinates(position.coords.latitude, position.coords.longitude);
      if (!check.ok) {
        setGeoError(t.validationErrors[check.errorKey]);
        return;
      }
      onLocationSelected(`${String(check.value.lat)}, ${String(check.value.lng)}`, check.value);
    },
    () => {
      setIsLocating(false);
      setGeoError(t.locationDenied);
    },
    { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: GEOLOCATION_MAX_AGE_MS },
  );
}

/**
 * Accessible city text field paired with on-demand browser geolocation ("Use my location")
 * and inline error alerts.
 *
 * @param props - City value, validation error, loading flag, localization, and callbacks.
 * @returns Location input grid and alert messages.
 */
export function LocationFields({
  city,
  cityError,
  isLoading,
  t,
  onCityChange,
  onLocationSelected,
}: LocationFieldsProps): ReactElement {
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const cityErrorId = cityError ? 'city-input-error' : undefined;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <label
            htmlFor="city-input"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            {t.cityLabel}
          </label>
          <input
            id="city-input"
            type="text"
            maxLength={CITY_MAX_LENGTH + 20}
            value={city}
            placeholder={t.cityPlaceholder}
            aria-invalid={Boolean(cityError)}
            aria-describedby={cityErrorId}
            onChange={(e) => {
              setGeoError(null);
              onCityChange(e.target.value);
            }}
            className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:outline-teal-400"
          />
        </div>

        <div className="md:col-span-4">
          <button
            type="button"
            disabled={isLoading || isLocating}
            onClick={() => {
              requestBrowserLocation(t, setIsLocating, setGeoError, onLocationSelected);
            }}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400"
          >
            <LocationIcon />
            <span>{isLocating ? t.locating : t.useLocation}</span>
          </button>
        </div>
      </div>

      {cityError && (
        <p
          id="city-input-error"
          role="alert"
          className="text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {cityError}
        </p>
      )}
      {geoError && (
        <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">
          {geoError}
        </p>
      )}
    </div>
  );
}
