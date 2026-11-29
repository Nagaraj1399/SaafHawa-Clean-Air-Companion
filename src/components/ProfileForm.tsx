import { useEffect, useMemo, useState, type ReactElement, type SyntheticEvent } from 'react';
import {
  BUDGET_LEVELS,
  CITY_MAX_LENGTH,
  COMMUTE_MODES,
  DEBOUNCE_DELAY_MS,
  GEOLOCATION_MAX_AGE_MS,
  GEOLOCATION_TIMEOUT_MS,
  HOME_TYPES,
  MAX_AQI,
  MIN_AQI,
  OUTDOOR_ACTIVITIES,
  SUPPORTED_LANGUAGES,
} from '../constants.ts';
import type { TranslationBundle } from '../i18n/index.ts';
import { createDebounce } from '../lib/cache.ts';
import { validateCity, validateCoordinates, validateManualAqi } from '../lib/validation.ts';
import type {
  BudgetLevel,
  CommuteMode,
  HomeType,
  LanguageCode,
  OutdoorActivity,
  UserProfile,
} from '../types/index.ts';
import { LocationIcon } from './Icons.tsx';

/** Props for the household & location input form. */
export interface ProfileFormProps {
  profile: UserProfile;
  t: TranslationBundle;
  isLoading: boolean;
  onProfileChange: (next: UserProfile) => void;
  onSubmitLive: (profile: UserProfile) => void;
  onSubmitManualAqi: (profile: UserProfile, manualAqi: number) => void;
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
};

/**
 * Accessible profile and location form supporting city entry, browser geolocation,
 * household vulnerability toggles, lifestyle selectors, language switching, and manual AQI fallback.
 *
 * @param props - Profile state, localization dictionary, loading flag, and submission handlers.
 * @returns Form section element.
 */
export function ProfileForm({
  profile,
  t,
  isLoading,
  onProfileChange,
  onSubmitLive,
  onSubmitManualAqi,
}: ProfileFormProps): ReactElement {
  const [cityError, setCityError] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [showManual, setShowManual] = useState<boolean>(false);
  const [manualAqiInput, setManualAqiInput] = useState<string>('245');
  const [manualAqiError, setManualAqiError] = useState<string | null>(null);

  const debouncedValidateCity = useMemo(
    () =>
      createDebounce((candidate: string) => {
        const res = validateCity(candidate);
        setCityError(res.ok ? null : t.validationErrors[res.errorKey]);
      }, DEBOUNCE_DELAY_MS),
    [t.validationErrors],
  );

  useEffect(() => {
    return () => {
      debouncedValidateCity.cancel();
    };
  }, [debouncedValidateCity]);

  const handleCityInput = (nextCity: string): void => {
    setGeoError(null);
    onProfileChange({
      ...profile,
      city: nextCity,
      coordinates: undefined,
    });
    debouncedValidateCity.call(nextCity);
  };

  const handleUseLocation = (): void => {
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
        const label = `${String(check.value.lat)}, ${String(check.value.lng)}`;
        setCityError(null);
        onProfileChange({
          ...profile,
          city: label,
          coordinates: check.value,
        });
      },
      () => {
        setIsLocating(false);
        setGeoError(t.locationDenied);
      },
      {
        timeout: GEOLOCATION_TIMEOUT_MS,
        maximumAge: GEOLOCATION_MAX_AGE_MS,
      },
    );
  };

  const handleLiveSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    debouncedValidateCity.cancel();
    const cityCheck = validateCity(profile.city);
    if (!cityCheck.ok) {
      setCityError(t.validationErrors[cityCheck.errorKey]);
      return;
    }
    setCityError(null);
    onSubmitLive({ ...profile, city: cityCheck.value });
  };

  const handleManualSubmit = (): void => {
    const cityCheck = validateCity(profile.city);
    if (!cityCheck.ok) {
      setCityError(t.validationErrors[cityCheck.errorKey]);
      return;
    }
    const aqiCheck = validateManualAqi(manualAqiInput);
    if (!aqiCheck.ok) {
      setManualAqiError(t.validationErrors[aqiCheck.errorKey]);
      return;
    }
    setCityError(null);
    setManualAqiError(null);
    onSubmitManualAqi({ ...profile, city: cityCheck.value }, aqiCheck.value);
  };

  const cityErrorId = cityError ? 'city-input-error' : undefined;
  const manualErrorId = manualAqiError ? 'manual-aqi-error' : undefined;

  return (
    <section
      aria-labelledby="profile-section-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
        <div>
          <h2
            id="profile-section-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {t.profileHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.profileSubheading}</p>
        </div>

        <div className="flex flex-col gap-1.5 sm:items-end">
          <label
            htmlFor="language-select"
            className="text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {t.languageLabel}
          </label>
          <select
            id="language-select"
            value={profile.language}
            onChange={(e) => {
              onProfileChange({ ...profile, language: e.target.value as LanguageCode });
            }}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:outline-teal-400"
          >
            {SUPPORTED_LANGUAGES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handleLiveSubmit} noValidate className="mt-5 space-y-5">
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
              value={profile.city}
              placeholder={t.cityPlaceholder}
              aria-invalid={Boolean(cityError)}
              aria-describedby={cityErrorId}
              onChange={(e) => {
                handleCityInput(e.target.value);
              }}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:outline-teal-400"
            />
          </div>

          <div className="md:col-span-4">
            <button
              type="button"
              disabled={isLoading || isLocating}
              onClick={handleUseLocation}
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

        <fieldset className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
          <legend className="px-1 text-sm font-medium text-slate-800 dark:text-slate-200">
            {t.householdLegend}
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={profile.hasKids}
                onChange={(e) => {
                  onProfileChange({ ...profile, hasKids: e.target.checked });
                }}
                className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              />
              <span>{t.hasKidsLabel}</span>
            </label>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={profile.hasElderly}
                onChange={(e) => {
                  onProfileChange({ ...profile, hasElderly: e.target.checked });
                }}
                className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              />
              <span>{t.hasElderlyLabel}</span>
            </label>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={profile.hasAsthma}
                onChange={(e) => {
                  onProfileChange({ ...profile, hasAsthma: e.target.checked });
                }}
                className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              />
              <span>{t.hasAsthmaLabel}</span>
            </label>
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="commute-select"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.commuteLabel}
            </label>
            <select
              id="commute-select"
              value={profile.commuteMode}
              onChange={(e) => {
                onProfileChange({ ...profile, commuteMode: e.target.value as CommuteMode });
              }}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {COMMUTE_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {t.commuteOptions[mode]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="outdoor-select"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.outdoorLabel}
            </label>
            <select
              id="outdoor-select"
              value={profile.outdoorActivity}
              onChange={(e) => {
                onProfileChange({
                  ...profile,
                  outdoorActivity: e.target.value as OutdoorActivity,
                });
              }}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {OUTDOOR_ACTIVITIES.map((activity) => (
                <option key={activity} value={activity}>
                  {t.outdoorOptions[activity]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="home-select"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.homeTypeLabel}
            </label>
            <select
              id="home-select"
              value={profile.homeType}
              onChange={(e) => {
                onProfileChange({ ...profile, homeType: e.target.value as HomeType });
              }}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {HOME_TYPES.map((home) => (
                <option key={home} value={home}>
                  {t.homeTypeOptions[home]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="budget-select"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.budgetLabel}
            </label>
            <select
              id="budget-select"
              value={profile.budget}
              onChange={(e) => {
                onProfileChange({ ...profile, budget: e.target.value as BudgetLevel });
              }}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {BUDGET_LEVELS.map((budget) => (
                <option key={budget} value={budget}>
                  {t.budgetOptions[budget]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 dark:focus-visible:outline-teal-300"
          >
            {isLoading ? t.loadingPlan : t.submitPlan}
          </button>

          <button
            type="button"
            aria-expanded={showManual}
            onClick={() => {
              setShowManual((prev) => !prev);
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.manualFallbackToggle}
          </button>
        </div>

        {showManual && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <label
              htmlFor="manual-aqi-input"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.manualAqiLabel}
            </label>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t.manualAqiHint}</p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                id="manual-aqi-input"
                type="number"
                min={MIN_AQI}
                max={MAX_AQI}
                value={manualAqiInput}
                aria-invalid={Boolean(manualAqiError)}
                aria-describedby={manualErrorId}
                onChange={(e) => {
                  setManualAqiInput(e.target.value);
                  setManualAqiError(null);
                }}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 sm:max-w-[180px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={handleManualSubmit}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
              >
                {t.applyManualAqi}
              </button>
            </div>
            {manualAqiError && (
              <p
                id="manual-aqi-error"
                role="alert"
                className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300"
              >
                {manualAqiError}
              </p>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
