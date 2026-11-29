import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CITY } from '../constants.ts';
import { applyDocumentLanguage, getTranslations, type TranslationBundle } from '../i18n/index.ts';
import { calculateWeeklyImpact } from '../lib/impact.ts';
import {
  ApiClientError,
  requestCompanionChat,
  requestCompanionPlan,
  requestLiveAqi,
} from '../services/apiClient.ts';
import type {
  AqiReading,
  ChatMessage,
  CompanionPlan,
  UserProfile,
  WeeklyImpactSummary,
} from '../types/index.ts';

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
  return {
    city,
    aqi,
    pm25: Math.round(aqi * 0.6),
    pm10: Math.round(aqi * 0.9),
    dominantPollutant: 'PM2.5',
    outlook24h: `Manual CPCB AQI entry of ${String(aqi)} applied for planning.`,
    observedAt: new Date().toISOString(),
    isManualFallback: true,
    sources: [],
  };
}

function mapErrorMessage(err: unknown, rateLimitMsg: string, genericMsg: string): string {
  return err instanceof ApiClientError && err.code === 'RATE_LIMITED' ? rateLimitMsg : genericMsg;
}

/** State and handlers returned by `useCompanion`. */
export interface CompanionState {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  t: TranslationBundle;
  aqi: AqiReading | null;
  plan: CompanionPlan | null;
  weeklyImpact: WeeklyImpactSummary | null;
  isLoadingPlan: boolean;
  planError: string | null;
  messages: ChatMessage[];
  isSendingChat: boolean;
  chatError: string | null;
  onSubmitLive: (submittedProfile: UserProfile) => Promise<void>;
  onSubmitManualAqi: (submittedProfile: UserProfile, manualAqi: number) => Promise<void>;
  onSendChat: (message: string) => Promise<void>;
}

function useCompanionChatState(
  profile: UserProfile,
  aqi: AqiReading | null,
  t: TranslationBundle,
): {
  messages: ChatMessage[];
  isSendingChat: boolean;
  chatError: string | null;
  onSendChat: (message: string) => Promise<void>;
} {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const onSendChat = useCallback(
    async (message: string): Promise<void> => {
      if (!aqi) return;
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
        setMessages([
          ...nextHistory,
          {
            id: `assistant-${String(Date.now())}`,
            role: 'assistant',
            text: res.reply,
            timestamp: new Date().toISOString(),
            isOffTopicRefusal: res.isOffTopicRefusal,
          },
        ]);
      } catch (err) {
        setChatError(mapErrorMessage(err, t.chatRateLimit, t.genericError));
      } finally {
        setIsSendingChat(false);
      }
    },
    [aqi, messages, profile, t.chatRateLimit, t.genericError],
  );

  return { messages, isSendingChat, chatError, onSendChat };
}

/**
 * Coordinates SaafHawa profile state, theme, live/manual AQI lookup, plan generation,
 * weekly impact calculation, and follow-up chat interactions.
 *
 * @returns Complete reactive state and memoized action callbacks for `App`.
 */
export function useCompanion(): CompanionState {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [aqi, setAqi] = useState<AqiReading | null>(null);
  const [plan, setPlan] = useState<CompanionPlan | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const t = useMemo(() => getTranslations(profile.language), [profile.language]);
  const weeklyImpact = useMemo(() => (plan ? calculateWeeklyImpact(plan) : null), [plan]);
  const chatState = useCompanionChatState(profile, aqi, t);

  useEffect(() => {
    applyDocumentLanguage(profile.language);
  }, [profile.language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const onToggleTheme = useCallback((): void => {
    setIsDark((prev) => !prev);
  }, []);

  const onSubmitLive = useCallback(
    async (submitted: UserProfile): Promise<void> => {
      setIsLoadingPlan(true);
      setPlanError(null);
      try {
        const reading = await requestLiveAqi(
          submitted.city,
          submitted.language,
          submitted.coordinates,
        );
        setAqi(reading);
        setPlan(await requestCompanionPlan(submitted, reading));
      } catch (err) {
        setPlanError(mapErrorMessage(err, t.planRateLimit, t.genericError));
      } finally {
        setIsLoadingPlan(false);
      }
    },
    [t.genericError, t.planRateLimit],
  );

  const onSubmitManualAqi = useCallback(
    async (submitted: UserProfile, manualAqi: number): Promise<void> => {
      setIsLoadingPlan(true);
      setPlanError(null);
      const reading = createManualReading(submitted.city, manualAqi);
      setAqi(reading);
      try {
        setPlan(await requestCompanionPlan(submitted, reading));
      } catch (err) {
        setPlanError(mapErrorMessage(err, t.planRateLimit, t.genericError));
      } finally {
        setIsLoadingPlan(false);
      }
    },
    [t.genericError, t.planRateLimit],
  );

  return {
    profile,
    setProfile,
    isDark,
    onToggleTheme,
    t,
    aqi,
    plan,
    weeklyImpact,
    isLoadingPlan,
    planError,
    ...chatState,
    onSubmitLive,
    onSubmitManualAqi,
  };
}
