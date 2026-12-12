import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { VehicleSelectionScreen } from '../screens/VehicleSelectionScreen';
import { VehicleProvider } from '../context/VehicleContext';
import { vehicleApi } from '../services/api';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../services/api', () => ({
  vehicleApi: {
    getAll: jest.fn(),
  },
  extractApiErrorMessage: jest.fn(() => 'Network unavailable'),
}));

describe('VehicleSelectionScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads curated vehicles, filters by search query, and navigates on selection', async () => {
    (vehicleApi.getAll as jest.Mock).mockResolvedValue([
      {
        id: 1,
        brand: 'Ford',
        model: 'Escape',
        year: 2022,
        fuelType: 'Hybrid',
        description: 'SUV',
        totalManuals: 2,
        indexedManuals: 2,
        availableLanguages: ['en', 'fr'],
      },
      {
        id: 2,
        brand: 'Nissan',
        model: 'Rogue',
        year: 2023,
        fuelType: 'Gasoline',
        description: 'Crossover',
        totalManuals: 1,
        indexedManuals: 1,
        availableLanguages: ['en'],
      },
    ]);

    const { getByText, getByTestId, queryByText } = render(
      <VehicleProvider>
        <VehicleSelectionScreen />
      </VehicleProvider>
    );

    await waitFor(() => {
      expect(getByText('Ford Escape')).toBeTruthy();
      expect(getByText('Nissan Rogue')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('vehicle-search-input'), 'Rogue');
    expect(queryByText('Ford Escape')).toBeNull();
    expect(getByText('Nissan Rogue')).toBeTruthy();

    fireEvent.press(getByTestId('vehicle-card-2'));
    expect(mockNavigate).toHaveBeenCalledWith('VehicleDetails', { vehicleId: 2 });
  });

  it('shows network error banner when backend fails', async () => {
    (vehicleApi.getAll as jest.Mock).mockRejectedValue(new Error('Network error'));

    const { getByText } = render(
      <VehicleProvider>
        <VehicleSelectionScreen />
      </VehicleProvider>
    );

    await waitFor(() => {
      expect(getByText('Network unavailable')).toBeTruthy();
    });
  });
});
