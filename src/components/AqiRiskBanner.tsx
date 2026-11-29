import { memo, type ReactElement } from 'react';
import type { TranslationBundle } from '../i18n/index.ts';
import { getAqiBand } from '../lib/aqiBands.ts';
import type { AqiBandMeta, AqiReading } from '../types/index.ts';
import { AqiBandRiskIcon, ExternalLinkIcon } from './Icons.tsx';

/** Props for the CPCB AQI status and risk banner. */
export interface AqiRiskBannerProps {
  reading: AqiReading | null;
  isLoading: boolean;
  error: string | null;
  t: TranslationBundle;
}

function PollutantMetrics({
  reading,
  t,
}: {
  reading: AqiReading;
  t: TranslationBundle;
}): ReactElement {
  return (
    <dl className="grid grid-cols-3 gap-4 border-t border-slate-300/60 pt-3 sm:border-t-0 sm:pt-0 dark:border-slate-700/60">
      <div>
        <dt className="text-xs text-slate-600 dark:text-slate-400">{t.pm25Label}</dt>
        <dd className="font-mono-tabular mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
          {reading.pm25}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-slate-600 dark:text-slate-400">{t.pm10Label}</dt>
        <dd className="font-mono-tabular mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
          {reading.pm10}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-slate-600 dark:text-slate-400">{t.dominantPollutantLabel}</dt>
        <dd className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
          {reading.dominantPollutant}
        </dd>
      </div>
    </dl>
  );
}

function AqiSourcesFooter({
  reading,
  t,
}: {
  reading: AqiReading;
  t: TranslationBundle;
}): ReactElement {
  return (
    <div className="mt-4 border-t border-slate-300/60 pt-3 text-xs text-slate-700 dark:border-slate-700/60 dark:text-slate-300">
      <p className="font-medium">{t.notMedicalAdvice}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="font-semibold">{t.sourcesLabel}:</span>
        {reading.sources.length === 0 ? (
          <span className="text-slate-600 dark:text-slate-400">{t.noSourcesNote}</span>
        ) : (
          reading.sources.map((src) => (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-300 dark:hover:text-teal-200"
            >
              <span>{src.title}</span>
              <ExternalLinkIcon />
            </a>
          ))
        )}
      </div>
    </div>
  );
}

function AqiBandCard({
  reading,
  band,
  t,
}: {
  reading: AqiReading;
  band: AqiBandMeta;
  t: TranslationBundle;
}): ReactElement {
  const bandText = t.bands[band.id];
  return (
    <div className={`mt-4 rounded-xl border p-5 ${band.surfaceClass} ${band.borderClass}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>{reading.city}</span>
            <span aria-hidden="true">·</span>
            <span>{reading.isManualFallback ? t.aqiManualTag : t.aqiLiveTag}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-4">
            <span className="font-mono-tabular text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {reading.aqi}
            </span>
            <div
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ${band.badgeClass}`}
            >
              <AqiBandRiskIcon icon={band.icon} />
              <span>{bandText.label}</span>
            </div>
          </div>
        </div>
        <PollutantMetrics reading={reading} t={t} />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-900 dark:text-slate-100">
        {bandText.guidance}
      </p>
      <div className="mt-3 text-sm text-slate-700 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {t.outlook24hLabel}:{' '}
        </span>
        <span>{reading.outlook24h}</span>
      </div>
      <AqiSourcesFooter reading={reading} t={t} />
    </div>
  );
}

/**
 * Displays live or manual CPCB AQI, PM2.5, PM10, dominant pollutant, 24h outlook,
 * verified HTTPS sources, and a colour-plus-icon risk band with non-medical disclaimer.
 *
 * @param props - Active reading, loading/error states, and translation dictionary.
 * @returns Accessible AQI risk banner section.
 */
export const AqiRiskBanner = memo(function AqiRiskBanner({
  reading,
  isLoading,
  error,
  t,
}: AqiRiskBannerProps): ReactElement {
  const band = reading ? getAqiBand(reading.aqi) : null;

  return (
    <section
      id="aqi-status"
      aria-labelledby="aqi-status-heading"
      aria-live="polite"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2
        id="aqi-status-heading"
        className="text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        {t.aqiSectionTitle}
      </h2>

      {isLoading && (
        <div className="mt-4 space-y-3" role="status">
          <p className="text-sm font-medium text-teal-800 dark:text-teal-300">{t.aqiLoading}</p>
          <div className="h-20 w-full rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {!isLoading && !error && !reading && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.aqiEmptyTitle}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.aqiEmptyBody}</p>
        </div>
      )}

      {!isLoading && reading && band && <AqiBandCard reading={reading} band={band} t={t} />}
    </section>
  );
});
