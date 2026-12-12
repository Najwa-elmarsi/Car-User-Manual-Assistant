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
import { Ionicons } from '@expo/vector-icons';
import { useSelectedVehicle } from '../context/VehicleContext';
import { chatApi, conversationApi, extractApiErrorMessage } from '../services/api';
import { ChatMessage } from '../types';
import { StructuredAssistantMessage } from '../components/StructuredAssistantMessage';
import { TypingIndicator } from '../components/TypingIndicator';
import { Colors, Layout, Shadows } from '../theme/colors';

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
        <View style={[styles.emptyCard, Shadows.card]}>
          <View style={styles.emptyIconBox}>
            <Ionicons name="car-sport-outline" size={32} color={Colors.accent} />
          </View>
          <Text style={styles.emptyTitle}>Select Your Vehicle First</Text>
          <Text style={styles.emptySubtitle}>
            To guarantee zero confusion between models or years, choose your exact vehicle before
            asking the assistant. Every answer is isolated to your vehicle&apos;s official manual.
          </Text>
          <TouchableOpacity
            style={styles.selectVehicleBtn}
            onPress={() => navigation.navigate('VehiclesTab')}
            activeOpacity={0.85}
          >
            <Ionicons name="car-sport" size={16} color="#FFFFFF" />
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
      keyboardVerticalOffset={84}
    >
      <View style={styles.chatShell}>
        {/* Context Header */}
        <View style={styles.vehicleBanner}>
          <View style={styles.bannerLeft}>
            <View style={styles.bannerCarIcon}>
              <Ionicons name="car-sport" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerLabel}>ACTIVE MANUAL CONTEXT</Text>
              <Text style={styles.bannerTitle} numberOfLines={1}>
                {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
              </Text>
            </View>
          </View>

          <View style={styles.bannerActions}>
            <TouchableOpacity
              style={styles.bannerGhostBtn}
              onPress={() => navigation.navigate('ConversationHistory')}
            >
              <Ionicons name="time-outline" size={14} color="#E5E7EB" />
              <Text style={styles.bannerGhostText}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bannerGhostBtn}
              onPress={() => {
                setConversationId(null);
                setMessages([]);
                setError(null);
              }}
            >
              <Ionicons name="add-outline" size={15} color="#FFFFFF" />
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
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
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
                    Answers are grounded strictly in the official {selectedVehicle.year} manual
                    with verifiable page references.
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
          </View>
        ) : null}

        {/* Input Composer */}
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
              onSubmitEditing={() => {
                if (Platform.OS === 'web' && isQuestionValid) sendQuestion(input);
              }}
              testID="chat-question-input"
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!isQuestionValid || sending) && styles.sendBtnDisabled]}
              onPress={() => sendQuestion(input)}
              disabled={!isQuestionValid || sending}
              testID="chat-send-button"
              activeOpacity={0.85}
            >
              <Ionicons name="send" size={16} color="#FFFFFF" />
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>
          {isTooShort ? (
            <Text style={styles.validationHint} testID="chat-length-hint">
              Enter at least {MIN_QUESTION_LENGTH} characters ({trimmedInput.length}/{MIN_QUESTION_LENGTH})
            </Text>
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  chatShell: {
    flex: 1,
    maxWidth: Layout.maxChatWidth,
    width: '100%',
    alignSelf: 'center',
    backgroundColor: Colors.background,
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 13, color: Colors.textSecondary },
  emptyVehicleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.background,
  },
  emptyCard: {
    maxWidth: 440,
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 28,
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
  emptyTitle: { fontSize: 21, fontWeight: '800', color: Colors.textPrimary, marginBottom: 8 },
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
    gap: 8,
    backgroundColor: Colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 12,
  },
  selectVehicleBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  vehicleBanner: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  bannerCarIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerLabel: { color: '#FCA5A5', fontSize: 10, fontWeight: '700', letterSpacing: 0.9 },
  bannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  bannerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bannerGhostText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chatContent: { padding: 16, gap: 16, paddingBottom: 24 },
  welcomeWrap: { paddingTop: 12, gap: 12 },
  welcomeHeader: { alignItems: 'center', paddingHorizontal: 12, marginBottom: 8, gap: 6 },
  welcomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 480,
  },
  suggestionsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.9,
    marginTop: 4,
  },
  suggestionsList: { gap: 9 },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: Colors.border,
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
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  userRow: { alignItems: 'flex-end', width: '100%' },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userBubbleText: { color: '#FFFFFF', fontSize: 14, lineHeight: 21 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, width: '100%' },
  assistantAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  assistantBubble: {
    flex: 1,
    maxWidth: '90%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 16,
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
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorText: { color: Colors.danger, fontSize: 13, fontWeight: '600', flex: 1 },
  composerOuter: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 11,
    maxHeight: 110,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  sendBtnDisabled: { backgroundColor: Colors.textSubtle },
  sendBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  validationHint: {
    marginTop: 6,
    marginLeft: 4,
    fontSize: 12,
    color: Colors.textMuted,
  },
});
