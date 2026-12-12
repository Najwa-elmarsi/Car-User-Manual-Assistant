import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';
import { Colors, Layout, Shadows } from '../theme/colors';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    setApiBaseUrl(urlInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.inner}>
        {/* Page Header */}
        <View style={styles.header}>
          <Text style={styles.kicker}>ABOUT &amp; SYSTEM SETTINGS</Text>
          <Text style={styles.pageTitle}>Car Manual Assistant</Text>
          <Text style={styles.pageSubtitle}>
            A precision Retrieval-Augmented Generation (RAG) automotive assistant grounded
            exclusively in verified manufacturer user manuals.
          </Text>
        </View>

        {/* How it Works / Architecture */}
        <View style={[styles.card, Shadows.card]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.iconBox}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Accuracy &amp; Zero-Hallucination Policy</Text>
              <Text style={styles.sectionSub}>Built for verifiable automotive guidance</Text>
            </View>
          </View>

          <View style={styles.featureList}>
            {[
              {
                icon: 'document-text-outline' as const,
                title: 'Official Manufacturer Sources',
                text: 'All documentation is curated from official vehicle owner manuals and indexed page by page in ChromaDB.',
              },
              {
                icon: 'git-branch-outline' as const,
                title: 'Strict Vehicle & Year Isolation',
                text: 'Vector retrieval filters strictly by brand, model, and model year so specifications are never mixed across vehicles.',
              },
              {
                icon: 'lock-closed-outline' as const,
                title: 'Secure Backend Architecture',
                text: 'Zero AI API keys live in the client app. All embeddings, vector search, safety guardrails, and LLM calls run strictly on the Spring Boot backend.',
              },
            ].map((item) => (
              <View key={item.title} style={styles.featureItem}>
                <Ionicons name={item.icon} size={18} color={Colors.primary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{item.title}</Text>
                  <Text style={styles.featureText}>{item.text}</Text>
                </View>
              </View>
            ))}
          </View>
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
              Review, resume, or manage your previous vehicle Q&amp;A sessions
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

        {/* Backend Connection Settings */}
        <View style={[styles.card, Shadows.card]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.iconBoxDark}>
              <Ionicons name="server-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Backend Server Connection</Text>
              <Text style={styles.sectionSub}>Spring Boot RAG API endpoint</Text>
            </View>
          </View>

          <Text style={styles.helperText}>
            Use http://localhost:8080/api on Web or iOS Simulator, http://10.0.2.2:8080/api on
            Android Emulator, or http://&lt;PC_LAN_IP&gt;:8080/api on Expo Go.
          </Text>

          <TextInput
            style={styles.input}
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://localhost:8080/api"
            placeholderTextColor={Colors.textSubtle}
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
            <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Save Backend URL</Text>
          </TouchableOpacity>
          {savedNotice && (
            <Text style={styles.savedText}>Backend URL updated successfully.</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingVertical: 20, paddingHorizontal: 16, paddingBottom: 40 },
  inner: { maxWidth: Layout.maxChatWidth, width: '100%', alignSelf: 'center', gap: 16 },
  header: { gap: 4 },
  kicker: { fontSize: 11, fontWeight: '700', color: Colors.accent, letterSpacing: 1 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: Colors.textSecondary, lineHeight: 21 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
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
  featureList: { gap: 12 },
  featureItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  featureTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  featureText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginTop: 2 },
  historyLinkCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  disclaimerCard: {
    backgroundColor: Colors.warningBg,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    gap: 6,
  },
  disclaimerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disclaimerTitle: { fontSize: 14, fontWeight: '700', color: Colors.warning },
  disclaimerText: { fontSize: 13, color: '#78350F', lineHeight: 20 },
  helperText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  savedText: { color: Colors.success, fontWeight: '600', fontSize: 12 },
});
