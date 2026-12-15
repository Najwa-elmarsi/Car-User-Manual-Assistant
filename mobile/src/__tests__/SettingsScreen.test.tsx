import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SettingsScreen } from '../screens/SettingsScreen';
import { checkBackendConnection, getApiBaseUrl, setApiBaseUrl } from '../services/api';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../services/api', () => ({
  getApiBaseUrl: jest.fn(() => 'http://10.0.2.2:8080/api'),
  getDefaultApiBaseUrl: jest.fn(() => 'http://10.0.2.2:8080/api'),
  getExpoHostIp: jest.fn(() => null),
  setApiBaseUrl: jest.fn(),
  resetApiBaseUrl: jest.fn(() => Promise.resolve('http://10.0.2.2:8080/api')),
  checkBackendConnection: jest.fn(),
}));

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('saves custom backend URL and tests connection cleanly', async () => {
    (checkBackendConnection as jest.Mock).mockResolvedValue({
      ok: true,
      latencyMs: 42,
      vehicleCount: 6,
    });

    const { getByTestId, getByText } = render(<SettingsScreen />);

    const input = getByTestId('settings-api-url-input');
    fireEvent.changeText(input, 'http://192.168.1.20:8080/api');
    fireEvent.press(getByText('Save URL'));

    expect(setApiBaseUrl).toHaveBeenCalledWith('http://192.168.1.20:8080/api');
    expect(getByText('Backend URL saved on device.')).toBeTruthy();

    fireEvent.press(getByText('Test'));
    await waitFor(() => {
      expect(checkBackendConnection).toHaveBeenCalledWith(getApiBaseUrl());
      expect(getByText('Connected (42ms · 6 vehicle(s) found)')).toBeTruthy();
    });
  });
});
