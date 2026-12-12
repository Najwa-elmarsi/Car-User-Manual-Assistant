import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSelectedVehicle } from '../context/VehicleContext';
import { chatApi, conversationApi, extractApiErrorMessage } from '../services/api';
import { ChatMessage } from '../types';
import { SourceCitationsCard } from '../components/SourceCitationsCard';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { Colors } from '../theme/colors';

const SUGGESTED_QUESTIONS = [
  'When should I change the engine oil?',
  'What is the recommended tire pressure?',
  'What does the yellow engine warning light mean?',
  'How often should I check the brake fluid?',
];

export const ChatAssistantScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { selectedVehicle } = useSelectedVehicle();

  const [conversationId, setConversationId] = useState<number | null>(
    route.params?.conversationId ?? null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const incomingConvId = route.params?.conversationId ?? null;
    setConversationId(incomingConvId);
    if (incomingConvId) {
      setLoadingHistory(true);
      conversationApi
        .getMessages(incomingConvId)
        .then((loaded) => setMessages(loaded))
        .catch((err) => setError(extractApiErrorMessage(err)))
        .finally(() => setLoadingHistory(false));
    } else {
      setMessages([]);
    }
  }, [route.params?.conversationId, selectedVehicle?.id]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!selectedVehicle || !trimmed || sending) {
      return;
    }

    setError(null);
    setInput('');
    setSending(true);

    const optimisticUserMsg: ChatMessage = {
      id: Date.now(),
      role: 'USER',
      content: trimmed,
      grounded: true,
      safetyWarning: null,
      sources: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const resp = await chatApi.ask({
        vehicleId: selectedVehicle.id,
        conversationId,
        question: trimmed,
      });

      setConversationId(resp.conversationId);
      const assistantMsg: ChatMessage = {
        id: resp.messageId,
        role: 'ASSISTANT',
        content: resp.answer,
        grounded: resp.grounded,
        safetyWarning: resp.safetyWarning,
        sources: resp.sources,
        createdAt: resp.timestamp,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (!selectedVehicle) {
    return (
      <View style={styles.emptyVehicleContainer}>
        <Text style={styles.emptyTitle}>Select a Vehicle First</Text>
        <Text style={styles.emptySubtitle}>
          To prevent mixing maintenance specifications between models, please choose your vehicle before starting a chat.
        </Text>
        <TouchableOpacity
          style={styles.selectVehicleBtn}
          onPress={() => navigation.navigate('VehiclesTab')}
        >
          <Text style={styles.selectVehicleBtnText}>Choose My Vehicle</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.vehicleBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerLabel}>ACTIVE MANUAL CONTEXT</Text>
          <Text style={styles.bannerTitle}>
            {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
          </Text>
        </View>
        <TouchableOpacity
          style={styles.newChatBtn}
          onPress={() => {
            setConversationId(null);
            setMessages([]);
            setError(null);
          }}
        >
          <Text style={styles.newChatText}>New Chat</Text>
        </TouchableOpacity>
      </View>

      {loadingHistory ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item, idx) => `${item.id}-${idx}`}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.suggestionsWrap}>
              <Text style={styles.suggestionsTitle}>Try asking about your {selectedVehicle.model}:</Text>
              {SUGGESTED_QUESTIONS.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={styles.suggestionChip}
                  onPress={() => sendQuestion(q)}
                >
                  <Text style={styles.suggestionChipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          }
          renderItem={({ item }) => {
            const isUser = item.role === 'USER';
            return (
              <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
                {!isUser && (
                  <View style={styles.badgeRow}>
                    <Text
                      style={[
                        styles.groundedBadge,
                        item.grounded ? styles.groundedTrue : styles.groundedFalse,
                      ]}
                    >
                      {item.grounded ? 'Grounded in Official Manual' : 'Not Found in Manual'}
                    </Text>
                  </View>
                )}
                <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>
                  {item.content}
                </Text>
                {!isUser && item.safetyWarning ? (
                  <SafetyAlertBanner warning={item.safetyWarning} />
                ) : null}
                {!isUser && item.sources && item.sources.length > 0 ? (
                  <SourceCitationsCard sources={item.sources} />
                ) : null}
              </View>
            );
          }}
        />
      )}

      {sending && (
        <View style={styles.typingRow} testID="chat-loading-indicator">
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.typingText}>Searching official manual & verifying sources...</Text>
        </View>
      )}

      {error ? (
        <View style={styles.errorBanner} testID="chat-error-banner">
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask about oil, warning lights, tires, brakes..."
          placeholderTextColor={Colors.textMuted}
          value={input}
          onChangeText={setInput}
          editable={!sending}
          multiline
          testID="chat-question-input"
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
          onPress={() => sendQuestion(input)}
          disabled={!input.trim() || sending}
          testID="chat-send-button"
        >
          <Text style={styles.sendBtnText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyVehicleContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, backgroundColor: Colors.background },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  selectVehicleBtn: { backgroundColor: Colors.primary, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 10 },
  selectVehicleBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  vehicleBanner: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerLabel: { color: '#93C5FD', fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  bannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  newChatBtn: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  newChatText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  chatContent: { padding: 14, gap: 12 },
  suggestionsWrap: { marginTop: 12, gap: 10 },
  suggestionsTitle: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, marginBottom: 4 },
  suggestionChip: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionChipText: { color: Colors.primary, fontSize: 13, fontWeight: '600' },
  bubble: { maxWidth: '92%', borderRadius: 14, padding: 12 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: Colors.primary },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badgeRow: { marginBottom: 6, flexDirection: 'row' },
  groundedBadge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  groundedTrue: { backgroundColor: Colors.successBg, color: Colors.success },
  groundedFalse: { backgroundColor: Colors.warningBg, color: Colors.warning },
  bubbleText: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  userBubbleText: { color: '#FFFFFF' },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  typingText: { fontSize: 12, color: Colors.textSecondary },
  errorBanner: { backgroundColor: Colors.dangerBg, paddingHorizontal: 14, paddingVertical: 8 },
  errorText: { color: Colors.danger, fontSize: 12, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 10,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  sendBtn: { backgroundColor: Colors.primary, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
  sendBtnDisabled: { backgroundColor: Colors.textMuted },
  sendBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
