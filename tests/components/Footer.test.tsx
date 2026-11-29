import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { Footer } from '../../src/components/Footer.tsx';
import { getTranslations } from '../../src/i18n/index.ts';

describe('Footer', () => {
  it('renders non-medical disclaimer and passes vitest-axe', async () => {
    const t = getTranslations('en');
    const { container } = render(<Footer t={t} />);
    expect(screen.getByText(t.footerDisclaimer)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
