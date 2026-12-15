import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  checkBackendConnection,
  ConnectionCheckResult,
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  getExpoHostIp,
  resetApiBaseUrl,
  setApiBaseUrl,
} from '../services/api';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';

function buildUrlPresets(): { label: string; url: string }[] {
  const presets: { label: string; url: string }[] = [];
  const defaultUrl = getDefaultApiBaseUrl();
  const hostIp = getExpoHostIp();
  if (hostIp) {
    presets.push({ label: `Wi-Fi PC (${hostIp})`, url: defaultUrl });
  } else if (!defaultUrl.includes('localhost') && !defaultUrl.includes('10.0.2.2')) {
    presets.push({ label: 'Wi-Fi PC', url: defaultUrl });
  }
  presets.push(
    { label: 'Android Emulator', url: 'http://10.0.2.2:8080/api' },
    { label: 'iOS Simulator', url: 'http://localhost:8080/api' }
  );
  return presets;
}

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectionResult, setConnectionResult] = useState<ConnectionCheckResult | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showSavedNotice = () => {
    setSavedNotice(true);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setSavedNotice(false);
      noticeTimerRef.current = null;
    }, 3000);
  };

  const handleSave = () => {
    Keyboard.dismiss();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setApiBaseUrl(trimmed);
    setUrlInput(getApiBaseUrl());
    triggerSuccessHaptic();
    showSavedNotice();
  };

  const handleReset = async () => {
    triggerSelectionHaptic();
    const fallback = await resetApiBaseUrl();
    setUrlInput(fallback);
    setConnectionResult(null);
    showSavedNotice();
  };

  const handleTestConnection = async () => {
    Keyboard.dismiss();
    triggerSelectionHaptic();
    setTesting(true);
    setConnectionResult(null);
    const result = await checkBackendConnection(urlInput);
    setConnectionResult(result);
    if (result.ok) {
      triggerSuccessHaptic();
    }
    setTesting(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Backend Server Connection (Primary Mobile Config) */}
      <View style={[styles.card, Shadows.card]}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.iconBoxDark}>
            <Ionicons name="server-outline" size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Backend Server Connection</Text>
            <Text style={styles.sectionSub}>Spring Boot RAG API · Saved locally</Text>
          </View>
        </View>

        <Text style={styles.helperText}>
          Use <Text style={styles.mono}>http://10.0.2.2:8080/api</Text> on Android Emulator, or{' '}
          <Text style={styles.mono}>http://&lt;PC_LAN_IP&gt;:8080/api</Text> on a physical Android
          phone over Wi-Fi.
        </Text>

        {/* Quick Presets */}
        <View style={styles.presetsRow}>
          {buildUrlPresets().map((preset) => (
            <TouchableOpacity
              key={preset.label}
              style={[
                styles.presetChip,
                urlInput.trim() === preset.url && styles.presetChipActive,
              ]}
              onPress={() => {
                triggerSelectionHaptic();
                setUrlInput(preset.url);
                setConnectionResult(null);
              }}
            >
              <Text
                style={[
                  styles.presetText,
                  urlInput.trim() === preset.url && styles.presetTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.input}
          value={urlInput}
          onChangeText={(text) => {
            setUrlInput(text);
            setConnectionResult(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          placeholder="http://192.168.1.15:8080/api"
          placeholderTextColor={Colors.textSubtle}
          testID="settings-api-url-input"
        />

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.testBtn}
            onPress={handleTestConnection}
            disabled={testing}
            activeOpacity={0.8}
          >
            {testing ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="pulse-outline" size={16} color={Colors.primary} />
            )}
            <Text style={styles.testBtnText}>{testing ? 'Testing...' : 'Test'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
            <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Save URL</Text>
          </TouchableOpacity>
        </View>

        {savedNotice && (
          <View style={styles.feedbackSuccess}>
            <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
            <Text style={styles.feedbackSuccessText}>Backend URL saved on device.</Text>
          </View>
        )}

        {connectionResult && (
          <View
            style={
              connectionResult.ok ? styles.feedbackSuccess : styles.feedbackError
            }
          >
            <Ionicons
              name={connectionResult.ok ? 'wifi' : 'cloud-offline-outline'}
              size={15}
              color={connectionResult.ok ? Colors.success : Colors.danger}
            />
            <Text
              style={
                connectionResult.ok
                  ? styles.feedbackSuccessText
                  : styles.feedbackErrorText
              }
            >
              {connectionResult.ok
                ? `Connected (${connectionResult.latencyMs}ms · ${connectionResult.vehicleCount ?? 0} vehicle(s) found)`
                : connectionResult.error || 'Connection failed.'}
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.resetLink} onPress={handleReset} hitSlop={8}>
          <Text style={styles.resetLinkText}>Reset to platform default</Text>
        </TouchableOpacity>
      </View>

      {/* Conversation History Quick Access */}
      <TouchableOpacity
        style={[styles.historyLinkCard, Shadows.card]}
        onPress={() => navigation.navigate('ChatTab', { screen: 'ConversationHistory' })}
        activeOpacity={0.82}
      >
        <View style={styles.iconBox}>
          <Ionicons name="time-outline" size={20} color={Colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Conversation History</Text>
          <Text style={styles.sectionSub}>
            Review, resume, or delete saved vehicle Q&amp;A sessions
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textSubtle} />
      </TouchableOpacity>

      {/* Automotive Safety Disclaimer */}
      <View style={styles.disclaimerCard}>
        <View style={styles.disclaimerHeader}>
          <Ionicons name="warning-outline" size={18} color={Colors.warning} />
          <Text style={styles.disclaimerTitle}>Automotive Safety Disclaimer</Text>
        </View>
        <Text style={styles.disclaimerText}>
          This assistant simplifies consulting official manufacturer manuals and never replaces
          professional mechanical diagnosis. For red dashboard warning lights, brake issues, or
          engine overheating, stop safely and contact an authorized service center.
        </Text>
      </View>

      {/* Architecture & Policy */}
      <View style={[styles.card, Shadows.card]}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.iconBox}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Zero-Hallucination RAG Policy</Text>
            <Text style={styles.sectionSub}>
              Native Mobile App · {Platform.OS.toUpperCase()} · v1.0.0
            </Text>
          </View>
        </View>

        <View style={styles.featureList}>
          {[
            {
              icon: 'document-text-outline' as const,
              title: 'Official Manufacturer Sources',
              text: 'Documentation is curated from official owner manuals and indexed page by page in ChromaDB.',
            },
            {
              icon: 'git-branch-outline' as const,
              title: 'Strict Vehicle & Year Isolation',
              text: 'Vector retrieval filters strictly by brand, model, and year so specifications are never mixed.',
            },
            {
              icon: 'lock-closed-outline' as const,
              title: 'Secure Backend Architecture',
              text: 'No AI API keys live in this mobile app. All embeddings, search, and LLM calls run on Spring Boot.',
            },
          ].map((item) => (
            <View key={item.title} style={styles.featureItem}>
              <Ionicons name={item.icon} size={17} color={Colors.primary} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureText}>{item.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDark: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  sectionSub: { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  helperText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  mono: { fontWeight: '700', color: Colors.textPrimary },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accentBorder,
  },
  presetText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  presetTextActive: { color: Colors.accent },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnRow: { flexDirection: 'row', gap: 10 },
  testBtn: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceMuted,
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  testBtnText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
  saveBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.primary,
    minHeight: 46,
    borderRadius: Radius.md,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  feedbackSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successBg,
    borderWidth: 1,
    borderColor: Colors.successBorder,
    borderRadius: Radius.sm,
    padding: 10,
  },
  feedbackSuccessText: { color: Colors.success, fontWeight: '600', fontSize: 12, flex: 1 },
  feedbackError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.sm,
    padding: 10,
  },
  feedbackErrorText: { color: Colors.danger, fontWeight: '600', fontSize: 12, flex: 1 },
  resetLink: { alignSelf: 'flex-start', paddingVertical: 2 },
  resetLinkText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted, textDecorationLine: 'underline' },
  historyLinkCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
  },
  disclaimerCard: {
    backgroundColor: Colors.warningBg,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    gap: 6,
  },
  disclaimerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disclaimerTitle: { fontSize: 14, fontWeight: '700', color: Colors.warning },
  disclaimerText: { fontSize: 13, color: '#78350F', lineHeight: 19 },
  featureList: { gap: 12 },
  featureItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  featureTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  featureText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginTop: 2 },
});
