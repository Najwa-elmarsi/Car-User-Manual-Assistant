import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ChatAssistantScreen } from '../screens/ChatAssistantScreen';
import { useSelectedVehicle } from '../context/VehicleContext';
import { chatApi } from '../services/api';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: {} }),
}));

jest.mock('../context/VehicleContext', () => ({
  useSelectedVehicle: jest.fn(),
}));

jest.mock('../services/api', () => ({
  chatApi: {
    ask: jest.fn(),
  },
  conversationApi: {
    getMessages: jest.fn(),
  },
  extractApiErrorMessage: jest.fn(() => 'Cannot reach backend server'),
}));

describe('ChatAssistantScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends question, displays grounded answer, safety alert, and manual page citation', async () => {
    (useSelectedVehicle as jest.Mock).mockReturnValue({
      selectedVehicle: {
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
      setSelectedVehicle: jest.fn(),
    });

    (chatApi.ask as jest.Mock).mockResolvedValue({
      conversationId: 10,
      messageId: 20,
      vehicleId: 1,
      vehicleDisplayName: 'Ford Escape (2022)',
      question: 'Red oil warning light is on',
      answer: 'Stop safely and switch off the engine immediately [Page 104].',
      grounded: true,
      safetyWarning: 'SAFETY ALERT: Pull over safely immediately.',
      sources: [
        {
          documentId: 1,
          manualTitle: '2022 Ford Escape Owner Manual',
          fileName: 'ford_escape_2022_owners_manual_en.pdf',
          pageNumber: 104,
          section: 'Warning Lamps',
          language: 'en',
          similarityScore: 0.91,
          excerpt: 'If the engine oil pressure warning lamp illuminates...',
        },
      ],
      latencyMs: 320,
      timestamp: new Date().toISOString(),
    });

    const { getByTestId, getByText } = render(<ChatAssistantScreen />);

    fireEvent.changeText(getByTestId('chat-question-input'), 'Red oil warning light is on');
    fireEvent.press(getByTestId('chat-send-button'));

    await waitFor(() => {
      expect(getByText('Stop safely and switch off the engine immediately [Page 104].')).toBeTruthy();
      expect(getByTestId('safety-alert-banner')).toBeTruthy();
      expect(getByTestId('source-citations-card')).toBeTruthy();
      expect(getByText('p. 104 (EN)')).toBeTruthy();
    });
  });

  it('displays error banner when chat API fails', async () => {
    (useSelectedVehicle as jest.Mock).mockReturnValue({
      selectedVehicle: {
        id: 1,
        brand: 'Ford',
        model: 'Escape',
        year: 2022,
        fuelType: 'Hybrid',
        description: 'SUV',
        totalManuals: 1,
        indexedManuals: 1,
        availableLanguages: ['en'],
      },
      setSelectedVehicle: jest.fn(),
    });
    (chatApi.ask as jest.Mock).mockRejectedValue(new Error('Network down'));

    const { getByTestId, getByText } = render(<ChatAssistantScreen />);
    fireEvent.changeText(getByTestId('chat-question-input'), 'What is tire pressure?');
    fireEvent.press(getByTestId('chat-send-button'));

    await waitFor(() => {
      expect(getByTestId('chat-error-banner')).toBeTruthy();
      expect(getByText('Cannot reach backend server')).toBeTruthy();
    });
  });

  it('keeps send button disabled until question meets the 3-character backend minimum', () => {
    (useSelectedVehicle as jest.Mock).mockReturnValue({
      selectedVehicle: {
        id: 1,
        brand: 'Ford',
        model: 'Escape',
        year: 2022,
        fuelType: 'Hybrid',
        description: 'SUV',
        totalManuals: 1,
        indexedManuals: 1,
        availableLanguages: ['en'],
      },
      setSelectedVehicle: jest.fn(),
    });

    const { getByTestId, queryByTestId } = render(<ChatAssistantScreen />);
    const input = getByTestId('chat-question-input');
    const sendBtn = getByTestId('chat-send-button');

    // Empty input -> disabled
    expect(sendBtn.props.accessibilityState?.disabled).toBe(true);
    expect(queryByTestId('chat-length-hint')).toBeNull();

    // 2 chars ("hi") -> still disabled with hint
    fireEvent.changeText(input, 'hi');
    expect(sendBtn.props.accessibilityState?.disabled).toBe(true);
    expect(getByTestId('chat-length-hint')).toBeTruthy();
    fireEvent.press(sendBtn);
    expect(chatApi.ask).not.toHaveBeenCalled();

    // 3 chars ("oil") -> enabled and hint disappears
    fireEvent.changeText(input, 'oil');
    expect(sendBtn.props.accessibilityState?.disabled).toBe(false);
    expect(queryByTestId('chat-length-hint')).toBeNull();
  });
});
