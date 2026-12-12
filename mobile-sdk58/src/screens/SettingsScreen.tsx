import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';
import { Colors } from '../theme/colors';

export const SettingsScreen: React.FC = () => {
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    setApiBaseUrl(urlInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Server Connection</Text>
        <Text style={styles.helperText}>
          Configure the Spring Boot API URL. Use http://10.0.2.2:8080/api on Android Emulator, http://localhost:8080/api on iOS Simulator, or http://&lt;YOUR_PC_LAN_IP&gt;:8080/api on a physical device with Expo Go.
        </Text>
        <TextInput
          style={styles.input}
          value={urlInput}
          onChangeText={setUrlInput}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="http://192.168.1.15:8080/api"
        />
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Backend URL</Text>
        </TouchableOpacity>
        {savedNotice && <Text style={styles.savedText}>Backend URL updated successfully.</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Architecture & Security Policy</Text>
        <Text style={styles.bodyText}>
          • Zero AI API keys are stored in this mobile app. All LLM, Embedding, and ChromaDB calls run strictly on the Spring Boot backend.{'\n'}
          • Official manufacturer manuals are pre-curated and verified on the backend.{'\n'}
          • This application is an academic Master Qualite Logicielle project and does not replace professional automotive diagnosis.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 6 },
  helperText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginBottom: 12 },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  saveBtn: { backgroundColor: Colors.primary, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  savedText: { color: Colors.success, fontWeight: '600', fontSize: 12, marginTop: 8 },
  bodyText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
});
