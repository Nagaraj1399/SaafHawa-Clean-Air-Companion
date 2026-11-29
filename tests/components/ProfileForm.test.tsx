import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ProfileForm } from '../../src/components/ProfileForm.tsx';
import { getTranslations } from '../../src/i18n/index.ts';
import type { UserProfile } from '../../src/types/index.ts';

const baseProfile: UserProfile = {
  city: 'New Delhi',
  hasKids: true,
  hasElderly: false,
  hasAsthma: false,
  commuteMode: 'public_transit',
  outdoorActivity: 'school_drop',
  homeType: 'apartment_closed',
  budget: 'low_budget',
  language: 'en',
};

describe('ProfileForm', () => {
  const t = getTranslations('en');

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('updates all household, lifestyle, and language controls and passes vitest-axe', async () => {
    const user = userEvent.setup();
    let current = { ...baseProfile };
    const onProfileChange = vi.fn((next: UserProfile) => {
      current = next;
    });
    const onSubmitLive = vi.fn();
    const onSubmitManualAqi = vi.fn();

    const { container, rerender } = render(
      <ProfileForm
        profile={current}
        t={t}
        isLoading={false}
        onProfileChange={onProfileChange}
        onSubmitLive={onSubmitLive}
        onSubmitManualAqi={onSubmitManualAqi}
      />,
    );

    await user.click(screen.getByLabelText(t.hasKidsLabel));
    expect(onProfileChange).toHaveBeenCalled();

    await user.click(screen.getByLabelText(t.hasElderlyLabel));
    await user.click(screen.getByLabelText(t.hasAsthmaLabel));
    await user.selectOptions(screen.getByLabelText(t.commuteLabel), 'carpool_ev');
    await user.selectOptions(screen.getByLabelText(t.outdoorLabel), 'outdoor_exercise');
    await user.selectOptions(screen.getByLabelText(t.homeTypeLabel), 'independent_house');
    await user.selectOptions(screen.getByLabelText(t.budgetLabel), 'moderate');
    await user.selectOptions(screen.getByLabelText(t.languageLabel), 'ta');

    expect(onProfileChange).toHaveBeenCalledTimes(8);

    rerender(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={false}
        onProfileChange={onProfileChange}
        onSubmitLive={onSubmitLive}
        onSubmitManualAqi={onSubmitManualAqi}
      />,
    );
    await user.click(screen.getByRole('button', { name: t.submitPlan }));
    expect(onSubmitLive).toHaveBeenCalledWith(baseProfile);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('validates empty city with debounced feedback and aria-invalid', async () => {
    const user = userEvent.setup();
    const onSubmitLive = vi.fn();
    const first = render(
      <ProfileForm
        profile={{ ...baseProfile, city: '' }}
        t={t}
        isLoading={false}
        onProfileChange={vi.fn()}
        onSubmitLive={onSubmitLive}
        onSubmitManualAqi={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: t.submitPlan }));
    expect(onSubmitLive).not.toHaveBeenCalled();
    expect(screen.getByLabelText(t.cityLabel)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.city_required);
    first.unmount();

    const { unmount } = render(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={false}
        onProfileChange={vi.fn()}
        onSubmitLive={onSubmitLive}
        onSubmitManualAqi={vi.fn()}
      />,
    );
    const input = screen.getByLabelText(t.cityLabel);
    await user.clear(input);
    await waitFor(
      () => {
        expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.city_required);
      },
      { timeout: 600 },
    );

    await user.type(input, 'Chennai');
    await waitFor(
      () => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      },
      { timeout: 600 },
    );
    unmount();
  });

  it('handles browser geolocation success, invalid coords, denied, and unsupported cases', async () => {
    const user = userEvent.setup();
    const onProfileChange = vi.fn();

    const originalGeo = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const { rerender } = render(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={false}
        onProfileChange={onProfileChange}
        onSubmitLive={vi.fn()}
        onSubmitManualAqi={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: t.useLocation }));
    expect(screen.getByRole('alert')).toHaveTextContent(t.locationUnsupported);

    const getCurrentPosition = vi.fn(
      (success: PositionCallback, _error?: PositionErrorCallback) => {
        success({
          coords: { latitude: 13.0827, longitude: 80.2707 } as GeolocationCoordinates,
          timestamp: Date.now(),
        } as GeolocationPosition);
      },
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    rerender(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={false}
        onProfileChange={onProfileChange}
        onSubmitLive={vi.fn()}
        onSubmitManualAqi={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: t.useLocation }));
    expect(onProfileChange).toHaveBeenCalledWith(
      expect.objectContaining({
        city: '13.0827, 80.2707',
        coordinates: { lat: 13.0827, lng: 80.2707 },
      }),
    );

    getCurrentPosition.mockImplementationOnce((success: PositionCallback) => {
      success({
        coords: { latitude: 999, longitude: 80 } as GeolocationCoordinates,
        timestamp: Date.now(),
      } as GeolocationPosition);
    });
    await user.click(screen.getByRole('button', { name: t.useLocation }));
    expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.coordinates_invalid);

    getCurrentPosition.mockImplementationOnce(
      (_success: PositionCallback, error?: PositionErrorCallback | null) => {
        error?.({ code: 1, message: 'Denied' } as GeolocationPositionError);
      },
    );
    await user.click(screen.getByRole('button', { name: t.useLocation }));
    expect(screen.getByRole('alert')).toHaveTextContent(t.locationDenied);

    getCurrentPosition.mockImplementationOnce(() => {});
    await user.click(screen.getByRole('button', { name: t.useLocation }));
    expect(screen.getByRole('button', { name: t.locating })).toBeDisabled();

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: originalGeo,
    });
  });

  it('supports manual AQI fallback entry and validation', async () => {
    const user = userEvent.setup();
    const onSubmitManualAqi = vi.fn();

    const { rerender } = render(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={false}
        onProfileChange={vi.fn()}
        onSubmitLive={vi.fn()}
        onSubmitManualAqi={onSubmitManualAqi}
      />,
    );

    await user.click(screen.getByRole('button', { name: t.manualFallbackToggle }));
    const manualInput = screen.getByLabelText(t.manualAqiLabel);
    await user.clear(manualInput);
    await user.type(manualInput, '1200');
    await user.click(screen.getByRole('button', { name: t.applyManualAqi }));

    expect(onSubmitManualAqi).not.toHaveBeenCalled();
    expect(manualInput).toHaveAttribute('aria-invalid', 'true');

    await user.clear(manualInput);
    await user.type(manualInput, '310');
    await user.click(screen.getByRole('button', { name: t.applyManualAqi }));
    expect(onSubmitManualAqi).toHaveBeenCalledWith(baseProfile, 310);

    rerender(
      <ProfileForm
        profile={{ ...baseProfile, city: '' }}
        t={t}
        isLoading={false}
        onProfileChange={vi.fn()}
        onSubmitLive={vi.fn()}
        onSubmitManualAqi={onSubmitManualAqi}
      />,
    );
    await user.click(screen.getByRole('button', { name: t.applyManualAqi }));
    expect(screen.getByText(t.validationErrors.city_required)).toBeInTheDocument();
  });

  it('disables submit buttons while loading', () => {
    render(
      <ProfileForm
        profile={baseProfile}
        t={t}
        isLoading={true}
        onProfileChange={vi.fn()}
        onSubmitLive={vi.fn()}
        onSubmitManualAqi={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: t.loadingPlan })).toBeDisabled();
    expect(screen.getByRole('button', { name: t.useLocation })).toBeDisabled();
  });
});
