import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ManualLibraryScreen } from '../screens/ManualLibraryScreen';
import { VehicleProvider } from '../context/VehicleContext';
import { manualApi, vehicleApi } from '../services/api';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../services/api', () => ({
  manualApi: {
    getAll: jest.fn(),
  },
  vehicleApi: {
    getAll: jest.fn(),
  },
  extractApiErrorMessage: jest.fn(() => 'Server unreachable'),
}));

describe('ManualLibraryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads curated manuals, filters by search query, and navigates to ChatTab', async () => {
    (vehicleApi.getAll as jest.Mock).mockResolvedValue([
      {
        id: 1,
        brand: 'Ford',
        model: 'Escape',
        year: 2022,
        fuelType: 'Hybrid',
        description: null,
        totalManuals: 1,
        indexedManuals: 1,
        availableLanguages: ['en'],
      },
      {
        id: 2,
        brand: 'Mazda',
        model: 'CX-5',
        year: 2023,
        fuelType: 'Gasoline',
        description: null,
        totalManuals: 1,
        indexedManuals: 1,
        availableLanguages: ['en'],
      },
    ]);

    (manualApi.getAll as jest.Mock).mockResolvedValue([
      {
        id: 10,
        vehicleId: 1,
        title: '2022 Ford Escape Owner Manual',
        fileName: 'ford_escape_2022_en.pdf',
        documentType: 'OWNER_MANUAL',
        language: 'en',
        officialSourceUrl: 'https://example.com/ford.pdf',
        pageCount: 410,
        chunkCount: 820,
        fileSizeBytes: 5000000,
        status: 'INDEXED',
        indexedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 11,
        vehicleId: 2,
        title: '2023 Mazda CX-5 Owner Manual',
        fileName: 'mazda_cx5_2023_en.pdf',
        documentType: 'OWNER_MANUAL',
        language: 'en',
        officialSourceUrl: null,
        pageCount: 520,
        chunkCount: 910,
        fileSizeBytes: 6000000,
        status: 'INDEXED',
        indexedAt: '2026-01-01T00:00:00Z',
      },
    ]);

    const { getByTestId, getByText, queryByText } = render(
      <VehicleProvider>
        <ManualLibraryScreen />
      </VehicleProvider>
    );

    await waitFor(() => {
      expect(getByText('2022 Ford Escape Owner Manual')).toBeTruthy();
      expect(getByText('2023 Mazda CX-5 Owner Manual')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('manual-library-search-input'), 'Mazda');
    expect(queryByText('2022 Ford Escape Owner Manual')).toBeNull();
    expect(getByText('2023 Mazda CX-5 Owner Manual')).toBeTruthy();

    fireEvent.press(getByText('Ask AI'));
    expect(mockNavigate).toHaveBeenCalledWith('ChatTab');
  });
});
