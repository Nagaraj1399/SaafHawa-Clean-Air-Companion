import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { Header } from '../../src/components/Header.tsx';
import { getTranslations } from '../../src/i18n/index.ts';

describe('Header', () => {
  it('renders semantic navigation, skip link, and theme toggle with zero a11y violations', async () => {
    const user = userEvent.setup();
    const onToggleTheme = vi.fn();
    const t = getTranslations('en');

    const { container, rerender } = render(
      <Header t={t} isDark={false} onToggleTheme={onToggleTheme} />,
    );

    expect(screen.getByText(t.skipToContent)).toHaveAttribute('href', '#main-content');
    const toggle = screen.getByRole('button', { name: t.themeToggleLabel });
    expect(toggle).toHaveTextContent(t.themeDark);
    await user.click(toggle);
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    expect(await axe(container)).toHaveNoViolations();

    rerender(<Header t={t} isDark={true} onToggleTheme={onToggleTheme} />);
    expect(screen.getByRole('button', { name: t.themeToggleLabel })).toHaveTextContent(
      t.themeLight,
    );
  });
});
