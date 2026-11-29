import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ChatPanel } from '../../src/components/ChatPanel.tsx';
import { CHAT_MAX_LENGTH } from '../../src/constants.ts';
import { getTranslations } from '../../src/i18n/index.ts';
import type { AqiReading, ChatMessage } from '../../src/types/index.ts';

const aqi: AqiReading = {
  city: 'New Delhi',
  aqi: 260,
  pm25: 145,
  pm10: 215,
  dominantPollutant: 'PM2.5',
  outlook24h: 'Hazy morning.',
  observedAt: '2026-11-29T09:00:00Z',
  isManualFallback: false,
  sources: [],
};

const messages: ChatMessage[] = [
  {
    id: '1',
    role: 'user',
    text: 'Should schools cancel outdoor sports?',
    timestamp: '2026-11-29T09:01:00Z',
  },
  {
    id: '2',
    role: 'assistant',
    text: 'At AQI 260, move PE indoors until air improves.',
    timestamp: '2026-11-29T09:01:05Z',
  },
  {
    id: '3',
    role: 'assistant',
    text: 'I can only help with air quality and clean living.',
    timestamp: '2026-11-29T09:02:00Z',
    isOffTopicRefusal: true,
  },
];

describe('ChatPanel', () => {
  const t = getTranslations('en');

  it('disables chat input before AQI loads and validates empty/overlong submissions', async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ChatPanel
        aqi={null}
        messages={[]}
        isSending={false}
        error={null}
        t={t}
        onSendMessage={onSendMessage}
      />,
    );

    expect(screen.getByLabelText(t.chatLabel)).toBeDisabled();
    expect(screen.getByRole('button', { name: t.chatSend })).toBeDisabled();

    rerender(
      <ChatPanel
        aqi={aqi}
        messages={[]}
        isSending={false}
        error={null}
        t={t}
        onSendMessage={onSendMessage}
      />,
    );

    await user.click(screen.getByRole('button', { name: t.chatSend }));
    expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.chat_required);
    expect(onSendMessage).not.toHaveBeenCalled();

    const input = screen.getByLabelText(t.chatLabel);
    await user.click(input);
    await user.paste('x'.repeat(CHAT_MAX_LENGTH + 1));
    await user.click(screen.getByRole('button', { name: t.chatSend }));
    expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.chat_too_long);
  });

  it('submits valid messages, renders role=log history with refusal tags, and passes vitest-axe', async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn().mockResolvedValue(undefined);

    const { container, rerender } = render(
      <ChatPanel
        aqi={aqi}
        messages={messages}
        isSending={false}
        error={null}
        t={t}
        onSendMessage={onSendMessage}
      />,
    );

    expect(screen.getByRole('log')).toHaveTextContent(/move PE indoors/i);
    expect(screen.getByRole('log')).toHaveTextContent(t.chatRefusalNote);

    await user.type(screen.getByLabelText(t.chatLabel), 'Are HEPA fans helpful?');
    await user.click(screen.getByRole('button', { name: t.chatSend }));
    expect(onSendMessage).toHaveBeenCalledWith('Are HEPA fans helpful?');

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <ChatPanel
        aqi={aqi}
        messages={messages}
        isSending={true}
        error="Rate limit"
        t={t}
        onSendMessage={onSendMessage}
      />,
    );
    expect(screen.getByRole('button', { name: t.chatSending })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Rate limit');
  });
});
