import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AqiBandRiskIcon,
  ExternalLinkIcon,
  LocationIcon,
  MoonIcon,
  SendIcon,
  SunIcon,
} from '../../src/components/Icons.tsx';
import type { AqiBandIcon } from '../../src/types/index.ts';

describe('Icons', () => {
  it('renders all CPCB risk icons and UI affordance icons with aria-hidden', () => {
    const variants: AqiBandIcon[] = ['leaf', 'check', 'alert', 'mask', 'shield', 'hazard'];
    for (const icon of variants) {
      const { container, unmount } = render(<AqiBandRiskIcon icon={icon} />);
      const svg = container.querySelector('svg');
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      unmount();
    }

    const { container } = render(
      <div>
        <LocationIcon />
        <SunIcon />
        <MoonIcon />
        <ExternalLinkIcon />
        <SendIcon />
      </div>,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(5);
  });
});
