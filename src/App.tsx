import { lazy, Suspense, type ReactElement } from 'react';
import { AqiRiskBanner } from './components/AqiRiskBanner.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { ImpactSummary } from './components/ImpactSummary.tsx';
import { PlanTabs } from './components/PlanTabs.tsx';
import { ProfileForm } from './components/ProfileForm.tsx';
import { useCompanion, type CompanionState } from './hooks/useCompanion.ts';

const LazyChatPanel = lazy(() => import('./components/ChatPanel.tsx'));

function CompanionWorkspace({ state }: { state: CompanionState }): ReactElement {
  const { t } = state;
  return (
    <div className="space-y-6">
      <ProfileForm
        profile={state.profile}
        t={t}
        isLoading={state.isLoadingPlan}
        onProfileChange={state.setProfile}
        onSubmitLive={(p) => {
          void state.onSubmitLive(p);
        }}
        onSubmitManualAqi={(p, manualValue) => {
          void state.onSubmitManualAqi(p, manualValue);
        }}
      />
      <AqiRiskBanner
        reading={state.aqi}
        isLoading={state.isLoadingPlan}
        error={state.planError}
        t={t}
      />
      <ImpactSummary impact={state.weeklyImpact} t={t} />
      <PlanTabs plan={state.plan} t={t} />
      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {t.chatSending}
          </div>
        }
      >
        <LazyChatPanel
          aqi={state.aqi}
          messages={state.messages}
          isSending={state.isSendingChat}
          error={state.chatError}
          t={t}
          onSendMessage={state.onSendChat}
        />
      </Suspense>
    </div>
  );
}

/**
 * Root SaafHawa – Clean Air Companion application coordinating household profile inputs,
 * live Search-grounded CPCB AQI risk assessment, structured 3-tab plans, impact metrics,
 * and contextual follow-up chat.
 *
 * @returns Complete accessible single-page application.
 */
export default function App(): ReactElement {
  const state = useCompanion();
  const { t } = state;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header t={t} isDark={state.isDark} onToggleTheme={state.onToggleTheme} />
      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6"
      >
        <div className="max-w-3xl space-y-2">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            {t.appName}
          </h1>
          <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300">
            {t.tagline}
          </p>
        </div>
        <ErrorBoundary
          title={t.errorBoundaryTitle}
          body={t.errorBoundaryBody}
          retryLabel={t.errorBoundaryRetry}
        >
          <CompanionWorkspace state={state} />
        </ErrorBoundary>
      </main>
      <Footer t={t} />
    </div>
  );
}
