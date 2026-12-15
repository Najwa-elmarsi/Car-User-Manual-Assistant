import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSelectedVehicle } from '../context/VehicleContext';
import { chatApi, conversationApi, extractApiErrorMessage } from '../services/api';
import { ChatMessage } from '../types';
import { StructuredAssistantMessage } from '../components/StructuredAssistantMessage';
import { TypingIndicator } from '../components/TypingIndicator';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerLightImpact, triggerSelectionHaptic } from '../utils/haptics';

const MIN_QUESTION_LENGTH = 3;
const MAX_QUESTION_LENGTH = 1000;

const SUGGESTED_QUESTIONS: { text: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { text: 'What does this dashboard warning light mean?', icon: 'warning-outline' },
  { text: 'How do I check the engine oil level?', icon: 'water-outline' },
  { text: 'What is the recommended tire pressure?', icon: 'speedometer-outline' },
  { text: 'How do I activate the cruise control?', icon: 'navigate-outline' },
  { text: 'How often should I perform maintenance?', icon: 'calendar-outline' },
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
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const incomingConvId = route.params?.conversationId ?? null;
    setConversationId(incomingConvId);
    setError(null);
    setLastFailedQuestion(null);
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

  useEffect(() => {
    const initialQuestion = route.params?.initialQuestion;
    if (typeof initialQuestion === 'string' && initialQuestion.trim().length > 0) {
      setInput(initialQuestion.trim());
    }
  }, [route.params?.initialQuestion]);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (messages.length > 0) {
        setTimeout(() => {
          listRef.current?.scrollToEnd({ animated: true });
        }, 120);
      }
    });
    return () => sub.remove();
  }, [messages.length]);

  const trimmedInput = input.trim();
  const isQuestionValid =
    trimmedInput.length >= MIN_QUESTION_LENGTH && trimmedInput.length <= MAX_QUESTION_LENGTH;
  const isTooShort = trimmedInput.length > 0 && trimmedInput.length < MIN_QUESTION_LENGTH;

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (
      !selectedVehicle ||
      trimmed.length < MIN_QUESTION_LENGTH ||
      trimmed.length > MAX_QUESTION_LENGTH ||
      sending
    ) {
      return;
    }

    triggerLightImpact();
    Keyboard.dismiss();
    setError(null);
    setLastFailedQuestion(null);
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
      setLastFailedQuestion(trimmed);
    } finally {
      setSending(false);
    }
  };

  if (!selectedVehicle) {
    return (
      <View style={styles.emptyVehicleContainer}>
        <View style={[styles.emptyCard, Shadows.card]}>
          <View style={styles.emptyIconBox}>
            <Ionicons name="car-sport-outline" size={32} color={Colors.accent} />
          </View>
          <Text style={styles.emptyTitle}>Select Your Vehicle First</Text>
          <Text style={styles.emptySubtitle}>
            Choose your exact brand, model, and year before asking the assistant. Every answer is
            strictly isolated to your vehicle&apos;s official manual.
          </Text>
          <TouchableOpacity
            style={styles.selectVehicleBtn}
            onPress={() => navigation.navigate('VehiclesTab')}
            activeOpacity={0.85}
          >
            <Ionicons name="car-sport" size={18} color="#FFFFFF" />
            <Text style={styles.selectVehicleBtnText}>Choose My Vehicle</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      {/* Active Vehicle Context Header */}
      <View style={styles.vehicleBanner}>
        <TouchableOpacity
          style={styles.bannerLeft}
          onPress={() => navigation.navigate('VehiclesTab')}
          activeOpacity={0.8}
        >
          <View style={styles.bannerCarIcon}>
            <Ionicons name="car-sport" size={16} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerLabel}>ACTIVE MANUAL</Text>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.bannerActions}>
          <TouchableOpacity
            style={styles.bannerGhostBtn}
            onPress={() => {
              triggerSelectionHaptic();
              navigation.navigate('ConversationHistory');
            }}
            hitSlop={6}
            accessibilityLabel="Conversation history"
          >
            <Ionicons name="time-outline" size={16} color="#E5E7EB" />
            <Text style={styles.bannerGhostText}>History</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bannerGhostBtn}
            onPress={() => {
              triggerSelectionHaptic();
              setConversationId(null);
              setMessages([]);
              setError(null);
              setLastFailedQuestion(null);
            }}
            hitSlop={6}
            accessibilityLabel="New conversation"
          >
            <Ionicons name="add-outline" size={17} color="#FFFFFF" />
            <Text style={styles.bannerGhostText}>New</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Message List */}
      {loadingHistory ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loadingText}>Loading conversation...</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item, idx) => `${item.id}-${idx}`}
          contentContainerStyle={styles.chatContent}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            if (messages.length > 0) {
              listRef.current?.scrollToEnd({ animated: true });
            }
          }}
          ListEmptyComponent={
            <View style={styles.welcomeWrap}>
              <View style={styles.welcomeHeader}>
                <View style={styles.welcomeIcon}>
                  <Ionicons name="sparkles" size={20} color={Colors.accent} />
                </View>
                <Text style={styles.welcomeTitle}>
                  Ask about your {selectedVehicle.brand} {selectedVehicle.model}
                </Text>
                <Text style={styles.welcomeSub}>
                  Grounded strictly in the official {selectedVehicle.year} owner&apos;s manual with
                  verifiable page references.
                </Text>
              </View>

              <Text style={styles.suggestionsLabel}>SUGGESTED QUESTIONS</Text>
              <View style={styles.suggestionsList}>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <TouchableOpacity
                    key={q.text}
                    style={[styles.suggestionChip, Shadows.card]}
                    onPress={() => sendQuestion(q.text)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.suggestionIcon}>
                      <Ionicons name={q.icon} size={16} color={Colors.accent} />
                    </View>
                    <Text style={styles.suggestionChipText}>{q.text}</Text>
                    <Ionicons name="arrow-forward" size={14} color={Colors.textSubtle} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const isUser = item.role === 'USER';
            if (isUser) {
              return (
                <View style={styles.userRow}>
                  <View style={styles.userBubble}>
                    <Text style={styles.userBubbleText}>{item.content}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View style={styles.assistantRow}>
                <View style={styles.assistantAvatar}>
                  <Ionicons name="car-sport" size={14} color="#FFFFFF" />
                </View>
                <View style={[styles.assistantBubble, Shadows.card]}>
                  <StructuredAssistantMessage message={item} />
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Animated Typing Indicator */}
      {sending && (
        <TypingIndicator
          vehicleLabel={`${selectedVehicle.brand} ${selectedVehicle.model}`}
        />
      )}

      {/* Error Banner */}
      {error ? (
        <View style={styles.errorBanner} testID="chat-error-banner">
          <Ionicons name="alert-circle" size={16} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
          {lastFailedQuestion ? (
            <TouchableOpacity
              style={styles.retryChip}
              onPress={() => sendQuestion(lastFailedQuestion)}
              hitSlop={6}
            >
              <Text style={styles.retryChipText}>Retry</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Native Mobile Input Composer */}
      <View style={styles.composerOuter}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={`Ask about your ${selectedVehicle.brand} ${selectedVehicle.model}...`}
            placeholderTextColor={Colors.textSubtle}
            value={input}
            onChangeText={setInput}
            editable={!sending}
            multiline
            maxLength={MAX_QUESTION_LENGTH}
            textAlignVertical="center"
            testID="chat-question-input"
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!isQuestionValid || sending) && styles.sendBtnDisabled]}
            onPress={() => sendQuestion(input)}
            disabled={!isQuestionValid || sending}
            testID="chat-send-button"
            accessibilityLabel="Send question"
            accessibilityRole="button"
            activeOpacity={0.85}
          >
            <Ionicons name="send" size={17} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        {isTooShort ? (
          <Text style={styles.validationHint} testID="chat-length-hint">
            Enter at least {MIN_QUESTION_LENGTH} characters ({trimmedInput.length}/
            {MIN_QUESTION_LENGTH})
          </Text>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 13, color: Colors.textSecondary },
  emptyVehicleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  emptyCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  selectVehicleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingHorizontal: 22,
    minHeight: 48,
    borderRadius: Radius.md,
    width: '100%',
  },
  selectVehicleBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  vehicleBanner: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  bannerCarIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerLabel: { color: '#FCA5A5', fontSize: 9, fontWeight: '700', letterSpacing: 0.9 },
  bannerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  bannerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    minHeight: 34,
  },
  bannerGhostText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chatContent: { padding: Spacing.md, gap: 14, paddingBottom: 20 },
  welcomeWrap: { paddingTop: 10, gap: 10 },
  welcomeHeader: { alignItems: 'center', paddingHorizontal: 12, marginBottom: 6, gap: 6 },
  welcomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  welcomeTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  suggestionsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.9,
    marginTop: 4,
  },
  suggestionsList: { gap: 8 },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 52,
  },
  suggestionIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionChipText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  userRow: { alignItems: 'flex-end', width: '100%' },
  userBubble: {
    maxWidth: '84%',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  userBubbleText: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, width: '100%' },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  assistantBubble: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerBg,
    borderTopWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: { color: Colors.danger, fontSize: 12, fontWeight: '600', flex: 1 },
  retryChip: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  retryChipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  composerOuter: {
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    maxHeight: 108,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.textSubtle },
  validationHint: {
    marginTop: 5,
    marginLeft: 12,
    fontSize: 11,
    color: Colors.textMuted,
  },
});
