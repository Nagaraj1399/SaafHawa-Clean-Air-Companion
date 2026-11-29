import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import { AqiRiskBanner } from './components/AqiRiskBanner.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { ImpactSummary } from './components/ImpactSummary.tsx';
import { PlanTabs } from './components/PlanTabs.tsx';
import { ProfileForm } from './components/ProfileForm.tsx';
import { DEFAULT_CITY } from './constants.ts';
import { applyDocumentLanguage, getTranslations } from './i18n/index.ts';
import { calculateWeeklyImpact } from './lib/impact.ts';
import {
  ApiClientError,
  requestCompanionChat,
  requestCompanionPlan,
  requestLiveAqi,
} from './services/apiClient.ts';
import type { AqiReading, ChatMessage, CompanionPlan, UserProfile } from './types/index.ts';

const LazyChatPanel = lazy(() => import('./components/ChatPanel.tsx'));

const INITIAL_PROFILE: UserProfile = {
  city: DEFAULT_CITY,
  hasKids: true,
  hasElderly: false,
  hasAsthma: false,
  commuteMode: 'public_transit',
  outdoorActivity: 'school_drop',
  homeType: 'apartment_closed',
  budget: 'low_budget',
  language: 'en',
};

function createManualReading(city: string, aqi: number): AqiReading {
  const pm25 = Math.round(aqi * 0.6);
  const pm10 = Math.round(aqi * 0.9);
  return {
    city,
    aqi,
    pm25,
    pm10,
    dominantPollutant: 'PM2.5',
    outlook24h: `Manual CPCB AQI entry of ${String(aqi)} applied for planning.`,
    observedAt: new Date().toISOString(),
    isManualFallback: true,
    sources: [],
  };
}

/**
 * Root SaafHawa – Clean Air Companion application coordinating household profile inputs,
 * live Search-grounded CPCB AQI risk assessment, structured 3-tab plans, impact metrics,
 * and contextual follow-up chat.
 *
 * @returns Complete accessible single-page application.
 */
export default function App(): ReactElement {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [aqi, setAqi] = useState<AqiReading | null>(null);
  const [plan, setPlan] = useState<CompanionPlan | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const t = useMemo(() => getTranslations(profile.language), [profile.language]);
  const weeklyImpact = useMemo(() => (plan ? calculateWeeklyImpact(plan) : null), [plan]);

  useEffect(() => {
    applyDocumentLanguage(profile.language);
  }, [profile.language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleToggleTheme = useCallback((): void => {
    setIsDark((prev) => !prev);
  }, []);

  const formatPlanError = useCallback(
    (err: unknown): string => {
      return err instanceof ApiClientError && err.code === 'RATE_LIMITED'
        ? t.planRateLimit
        : t.genericError;
    },
    [t.genericError, t.planRateLimit],
  );

  const handleSubmitLive = useCallback(
    async (submittedProfile: UserProfile): Promise<void> => {
      setIsLoadingPlan(true);
      setPlanError(null);
      try {
        const liveReading = await requestLiveAqi(
          submittedProfile.city,
          submittedProfile.language,
          submittedProfile.coordinates,
        );
        setAqi(liveReading);
        const generatedPlan = await requestCompanionPlan(submittedProfile, liveReading);
        setPlan(generatedPlan);
      } catch (err) {
        setPlanError(formatPlanError(err));
      } finally {
        setIsLoadingPlan(false);
      }
    },
    [formatPlanError],
  );

  const handleSubmitManualAqi = useCallback(
    async (submittedProfile: UserProfile, manualAqi: number): Promise<void> => {
      setIsLoadingPlan(true);
      setPlanError(null);
      const manualReading = createManualReading(submittedProfile.city, manualAqi);
      setAqi(manualReading);
      try {
        const generatedPlan = await requestCompanionPlan(submittedProfile, manualReading);
        setPlan(generatedPlan);
      } catch (err) {
        setPlanError(formatPlanError(err));
      } finally {
        setIsLoadingPlan(false);
      }
    },
    [formatPlanError],
  );

  const handleSendChat = useCallback(
    async (message: string): Promise<void> => {
      if (!aqi) {
        return;
      }
      const userMsg: ChatMessage = {
        id: `user-${String(Date.now())}`,
        role: 'user',
        text: message,
        timestamp: new Date().toISOString(),
      };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setIsSendingChat(true);
      setChatError(null);

      try {
        const res = await requestCompanionChat(profile, aqi, messages, message);
        const assistantMsg: ChatMessage = {
          id: `assistant-${String(Date.now())}`,
          role: 'assistant',
          text: res.reply,
          timestamp: new Date().toISOString(),
          isOffTopicRefusal: res.isOffTopicRefusal,
        };
        setMessages([...nextHistory, assistantMsg]);
      } catch (err) {
        if (err instanceof ApiClientError && err.code === 'RATE_LIMITED') {
          setChatError(t.chatRateLimit);
        } else {
          setChatError(t.genericError);
        }
      } finally {
        setIsSendingChat(false);
      }
    },
    [aqi, messages, profile, t.chatRateLimit, t.genericError],
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header t={t} isDark={isDark} onToggleTheme={handleToggleTheme} />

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
          <div className="space-y-6">
            <ProfileForm
              profile={profile}
              t={t}
              isLoading={isLoadingPlan}
              onProfileChange={setProfile}
              onSubmitLive={(p) => {
                void handleSubmitLive(p);
              }}
              onSubmitManualAqi={(p, manualValue) => {
                void handleSubmitManualAqi(p, manualValue);
              }}
            />

            <AqiRiskBanner reading={aqi} isLoading={isLoadingPlan} error={planError} t={t} />

            <ImpactSummary impact={weeklyImpact} t={t} />

            <PlanTabs plan={plan} t={t} />

            <Suspense
              fallback={
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  {t.chatSending}
                </div>
              }
            >
              <LazyChatPanel
                aqi={aqi}
                messages={messages}
                isSending={isSendingChat}
                error={chatError}
                t={t}
                onSendMessage={handleSendChat}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </main>

      <Footer t={t} />
    </div>
  );
}
