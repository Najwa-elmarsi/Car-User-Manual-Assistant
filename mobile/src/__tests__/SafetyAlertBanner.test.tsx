import React from 'react';
import { render } from '@testing-library/react-native';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';

describe('SafetyAlertBanner', () => {
  it('renders critical automotive safety warning text', () => {
    const { getByText, getByTestId } = render(
      <SafetyAlertBanner warning="Stop the vehicle safely immediately." />
    );

    expect(getByTestId('safety-alert-banner')).toBeTruthy();
    expect(getByText('Critical Automotive Safety Notice')).toBeTruthy();
    expect(getByText('Stop the vehicle safely immediately.')).toBeTruthy();
  });
});
