import { useEffect, useMemo, useState, type ReactElement, type SyntheticEvent } from 'react';
import { DEBOUNCE_DELAY_MS } from '../constants.ts';
import type { TranslationBundle } from '../i18n/index.ts';
import { createDebounce } from '../lib/cache.ts';
import { validateCity } from '../lib/validation.ts';
import type { UserProfile } from '../types/index.ts';
import { CommuteFields } from './profile/CommuteFields.tsx';
import { HomeFields } from './profile/HomeFields.tsx';
import { HouseholdFields } from './profile/HouseholdFields.tsx';
import { LocationFields } from './profile/LocationFields.tsx';
import { ManualAqiPanel } from './profile/ManualAqiPanel.tsx';
import { ProfileHeader } from './profile/ProfileHeader.tsx';

/** Props for the household & location input form. */
export interface ProfileFormProps {
  profile: UserProfile;
  t: TranslationBundle;
  isLoading: boolean;
  onProfileChange: (next: UserProfile) => void;
  onSubmitLive: (profile: UserProfile) => void;
  onSubmitManualAqi: (profile: UserProfile, manualAqi: number) => void;
}

interface CityValidationController {
  cityError: string | null;
  clearCityError: () => void;
  scheduleCityCheck: (candidate: string) => void;
  validateCityNow: (candidate: string) => string | null;
}

function useCityValidation(
  validationErrors: TranslationBundle['validationErrors'],
): CityValidationController {
  const [cityError, setCityError] = useState<string | null>(null);
  const debouncedCheck = useMemo(
    () =>
      createDebounce((candidate: string) => {
        const res = validateCity(candidate);
        setCityError(res.ok ? null : validationErrors[res.errorKey]);
      }, DEBOUNCE_DELAY_MS),
    [validationErrors],
  );

  useEffect(() => {
    return () => {
      debouncedCheck.cancel();
    };
  }, [debouncedCheck]);

  const validateCityNow = (candidate: string): string | null => {
    debouncedCheck.cancel();
    const res = validateCity(candidate);
    if (!res.ok) {
      setCityError(validationErrors[res.errorKey]);
      return null;
    }
    setCityError(null);
    return res.value;
  };

  return {
    cityError,
    clearCityError: () => {
      setCityError(null);
    },
    scheduleCityCheck: (candidate) => {
      debouncedCheck.call(candidate);
    },
    validateCityNow,
  };
}

/**
 * Accessible profile and location form composing focused field groups for location,
 * household sensitivities, commute, home setup, language, and manual AQI fallback.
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
  const [showManual, setShowManual] = useState<boolean>(false);
  const { cityError, clearCityError, scheduleCityCheck, validateCityNow } = useCityValidation(
    t.validationErrors,
  );

  const handleLiveSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const validCity = validateCityNow(profile.city);
    if (validCity) {
      onSubmitLive({ ...profile, city: validCity });
    }
  };

  const handleManualSubmit = (manualAqi: number): void => {
    const validCity = validateCityNow(profile.city);
    if (validCity) {
      onSubmitManualAqi({ ...profile, city: validCity }, manualAqi);
    }
  };

  return (
    <section
      aria-labelledby="profile-section-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <ProfileHeader
        language={profile.language}
        t={t}
        onLanguageChange={(language) => {
          onProfileChange({ ...profile, language });
        }}
      />

      <form onSubmit={handleLiveSubmit} noValidate className="mt-5 space-y-5">
        <LocationFields
          city={profile.city}
          cityError={cityError}
          isLoading={isLoading}
          t={t}
          onCityChange={(city) => {
            onProfileChange({ ...profile, city, coordinates: undefined });
            scheduleCityCheck(city);
          }}
          onLocationSelected={(city, coordinates) => {
            clearCityError();
            onProfileChange({ ...profile, city, coordinates });
          }}
        />

        <HouseholdFields
          hasKids={profile.hasKids}
          hasElderly={profile.hasElderly}
          hasAsthma={profile.hasAsthma}
          t={t}
          onChange={(patch) => {
            onProfileChange({ ...profile, ...patch });
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CommuteFields
            commuteMode={profile.commuteMode}
            outdoorActivity={profile.outdoorActivity}
            t={t}
            onCommuteChange={(commuteMode) => {
              onProfileChange({ ...profile, commuteMode });
            }}
            onOutdoorChange={(outdoorActivity) => {
              onProfileChange({ ...profile, outdoorActivity });
            }}
          />
          <HomeFields
            homeType={profile.homeType}
            budget={profile.budget}
            t={t}
            onHomeTypeChange={(homeType) => {
              onProfileChange({ ...profile, homeType });
            }}
            onBudgetChange={(budget) => {
              onProfileChange({ ...profile, budget });
            }}
          />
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
          <ManualAqiPanel isLoading={isLoading} t={t} onApplyManualAqi={handleManualSubmit} />
        )}
      </form>
    </section>
  );
}
