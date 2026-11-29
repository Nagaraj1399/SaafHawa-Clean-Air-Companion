import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../src/components/ErrorBoundary.tsx';

function Bomb({ shouldThrow }: { shouldThrow: boolean }): ReactElement {
  if (shouldThrow) {
    throw new Error('Render crash');
  }
  return <p>Healthy content</p>;
}

describe('ErrorBoundary', () => {
  it('catches rendering errors and resets cleanly', async () => {
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();
    let broken = true;

    const { rerender } = render(
      <ErrorBoundary
        title="Section error"
        body="Recover safely"
        retryLabel="Reset"
        onReset={onReset}
      >
        <Bomb shouldThrow={broken} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Section error');
    broken = false;
    rerender(
      <ErrorBoundary
        title="Section error"
        body="Recover safely"
        retryLabel="Reset"
        onReset={onReset}
      >
        <Bomb shouldThrow={broken} />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Healthy content')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
