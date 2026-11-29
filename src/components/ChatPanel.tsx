import { memo, useState, type ReactElement, type SyntheticEvent } from 'react';
import { CHAT_MAX_LENGTH } from '../constants.ts';
import type { TranslationBundle } from '../i18n/index.ts';
import { validateChatMessage } from '../lib/validation.ts';
import type { AqiReading, ChatMessage } from '../types/index.ts';
import { SendIcon } from './Icons.tsx';

/** Props for the contextual follow-up companion chat panel. */
export interface ChatPanelProps {
  aqi: AqiReading | null;
  messages: readonly ChatMessage[];
  isSending: boolean;
  error: string | null;
  t: TranslationBundle;
  onSendMessage: (message: string) => Promise<void>;
}

function ChatMessageList({
  messages,
  t,
}: {
  messages: readonly ChatMessage[];
  t: TranslationBundle;
}): ReactElement {
  return (
    <div
      role="log"
      aria-live="polite"
      aria-label={t.chatHeading}
      className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
    >
      {messages.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.chatEmpty}</p>
      ) : (
        messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-lg border p-3 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'ml-auto max-w-xl border-teal-200 bg-teal-50 text-slate-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-slate-100'
                : 'mr-auto max-w-2xl border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {msg.role === 'user' ? 'You' : t.appName}
              {msg.isOffTopicRefusal ? ` · ${t.chatRefusalNote}` : ''}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{msg.text}</p>
          </div>
        ))
      )}
    </div>
  );
}

function ChatComposer({
  aqi,
  isSending,
  activeError,
  draft,
  t,
  onDraftChange,
  onSubmit,
}: {
  aqi: AqiReading | null;
  isSending: boolean;
  activeError: string | null;
  draft: string;
  t: TranslationBundle;
  onDraftChange: (value: string) => void;
  onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
}): ReactElement {
  const errorId = activeError ? 'chat-input-error' : undefined;
  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-2">
      <label
        htmlFor="chat-message-input"
        className="block text-sm font-medium text-slate-800 dark:text-slate-200"
      >
        {t.chatLabel}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="chat-message-input"
          type="text"
          maxLength={CHAT_MAX_LENGTH + 50}
          value={draft}
          disabled={!aqi || isSending}
          placeholder={aqi ? t.chatPlaceholder : t.aqiEmptyTitle}
          aria-invalid={Boolean(activeError)}
          aria-describedby={errorId}
          onChange={(e) => {
            onDraftChange(e.target.value);
          }}
          className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:outline-teal-400"
        />
        <button
          type="submit"
          disabled={!aqi || isSending}
          aria-label={isSending ? t.chatSending : t.chatSend}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
        >
          <SendIcon />
          <span>{isSending ? t.chatSending : t.chatSend}</span>
        </button>
      </div>
      {activeError && (
        <p
          id="chat-input-error"
          role="alert"
          className="text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {activeError}
        </p>
      )}
    </form>
  );
}

/**
 * Lazy-loaded contextual follow-up chat panel preserving location, AQI, and household context.
 * Uses `role="log"` and `aria-live="polite"` for screen-reader announcements.
 *
 * @param props - Active AQI context, chat history, sending/error state, and submit handler.
 * @returns Chat section element.
 */
export const ChatPanel = memo(function ChatPanel({
  aqi,
  messages,
  isSending,
  error,
  t,
  onSendMessage,
}: ChatPanelProps): ReactElement {
  const [draft, setDraft] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const check = validateChatMessage(draft);
    if (!check.ok) {
      setValidationError(t.validationErrors[check.errorKey]);
      return;
    }
    setValidationError(null);
    setDraft('');
    await onSendMessage(check.value);
  };

  return (
    <section
      id="companion-chat"
      aria-labelledby="companion-chat-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="companion-chat-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          {t.chatHeading}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.chatSubheading}</p>
      </div>
      <ChatMessageList messages={messages} t={t} />
      <ChatComposer
        aqi={aqi}
        isSending={isSending}
        activeError={validationError ?? error}
        draft={draft}
        t={t}
        onDraftChange={(value) => {
          setDraft(value);
          setValidationError(null);
        }}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
      />
    </section>
  );
});

export default ChatPanel;
