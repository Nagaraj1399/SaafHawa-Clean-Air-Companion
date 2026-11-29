import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { CommuteFields } from '../../../src/components/profile/CommuteFields.tsx';
import { HomeFields } from '../../../src/components/profile/HomeFields.tsx';
import { HouseholdFields } from '../../../src/components/profile/HouseholdFields.tsx';
import { LocationFields } from '../../../src/components/profile/LocationFields.tsx';
import { ManualAqiPanel } from '../../../src/components/profile/ManualAqiPanel.tsx';
import { ProfileHeader } from '../../../src/components/profile/ProfileHeader.tsx';
import { getTranslations } from '../../../src/i18n/index.ts';

describe('Profile subcomponents', () => {
  const t = getTranslations('en');

  it('ProfileHeader renders heading and emits language switches', async () => {
    const user = userEvent.setup();
    const onLanguageChange = vi.fn();
    const { container } = render(
      <ProfileHeader language="en" t={t} onLanguageChange={onLanguageChange} />,
    );

    await user.selectOptions(screen.getByLabelText(t.languageLabel), 'hi');
    expect(onLanguageChange).toHaveBeenCalledWith('hi');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('LocationFields handles city edits and displays errors accessibly', async () => {
    const user = userEvent.setup();
    const onCityChange = vi.fn();
    const { container } = render(
      <LocationFields
        city="Pune"
        cityError={t.validationErrors.city_required}
        isLoading={false}
        t={t}
        onCityChange={onCityChange}
        onLocationSelected={vi.fn()}
      />,
    );

    const input = screen.getByLabelText(t.cityLabel);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    await user.type(input, 'X');
    expect(onCityChange).toHaveBeenCalledWith('PuneX');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('HouseholdFields toggles all three sensitivity checkboxes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <HouseholdFields
        hasKids={false}
        hasElderly={true}
        hasAsthma={false}
        t={t}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByLabelText(t.hasKidsLabel));
    await user.click(screen.getByLabelText(t.hasElderlyLabel));
    await user.click(screen.getByLabelText(t.hasAsthmaLabel));
    expect(onChange).toHaveBeenNthCalledWith(1, { hasKids: true });
    expect(onChange).toHaveBeenNthCalledWith(2, { hasElderly: false });
    expect(onChange).toHaveBeenNthCalledWith(3, { hasAsthma: true });
    expect(await axe(container)).toHaveNoViolations();
  });

  it('CommuteFields and HomeFields emit typed option updates cleanly', async () => {
    const user = userEvent.setup();
    const onCommuteChange = vi.fn();
    const onOutdoorChange = vi.fn();
    const onHomeTypeChange = vi.fn();
    const onBudgetChange = vi.fn();

    const { container } = render(
      <div>
        <CommuteFields
          commuteMode="public_transit"
          outdoorActivity="school_drop"
          t={t}
          onCommuteChange={onCommuteChange}
          onOutdoorChange={onOutdoorChange}
        />
        <HomeFields
          homeType="apartment_closed"
          budget="low_budget"
          t={t}
          onHomeTypeChange={onHomeTypeChange}
          onBudgetChange={onBudgetChange}
        />
      </div>,
    );

    await user.selectOptions(screen.getByLabelText(t.commuteLabel), 'walk_cycle');
    await user.selectOptions(screen.getByLabelText(t.outdoorLabel), 'outdoor_exercise');
    await user.selectOptions(screen.getByLabelText(t.homeTypeLabel), 'cross_ventilated');
    await user.selectOptions(screen.getByLabelText(t.budgetLabel), 'moderate');

    expect(onCommuteChange).toHaveBeenCalledWith('walk_cycle');
    expect(onOutdoorChange).toHaveBeenCalledWith('outdoor_exercise');
    expect(onHomeTypeChange).toHaveBeenCalledWith('cross_ventilated');
    expect(onBudgetChange).toHaveBeenCalledWith('moderate');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('ManualAqiPanel validates bounds and clears error on input change', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const { container } = render(
      <ManualAqiPanel isLoading={false} t={t} onApplyManualAqi={onApply} />,
    );

    const input = screen.getByLabelText(t.manualAqiLabel);
    await user.clear(input);
    await user.type(input, '-10');
    await user.click(screen.getByRole('button', { name: t.applyManualAqi }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(t.validationErrors.aqi_invalid);

    await user.clear(input);
    await user.type(input, '180');
    await user.click(screen.getByRole('button', { name: t.applyManualAqi }));
    expect(onApply).toHaveBeenCalledWith(180);
    expect(await axe(container)).toHaveNoViolations();
  });
});
