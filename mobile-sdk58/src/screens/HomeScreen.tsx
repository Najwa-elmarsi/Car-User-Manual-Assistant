import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Colors } from '../theme/colors';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { selectedVehicle } = useSelectedVehicle();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.heroBadge}>OFFICIAL MANUAL RAG ASSISTANT</Text>
        <Text style={styles.heroTitle}>Car User Manual Assistant</Text>
        <Text style={styles.heroSubtitle}>
          Ask maintenance, warning light, tire pressure, and fluid questions grounded exclusively in curated official manufacturer manuals.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Active Vehicle</Text>
        {selectedVehicle ? (
          <View>
            <Text style={styles.vehicleName}>
              {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
            </Text>
            <Text style={styles.vehicleMeta}>
              {selectedVehicle.indexedManuals} / {selectedVehicle.totalManuals} official manual(s) indexed
              {' • '}Languages: {selectedVehicle.availableLanguages.join(', ').toUpperCase() || 'N/A'}
            </Text>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => navigation.navigate('ChatTab')}
              >
                <Text style={styles.primaryButtonText}>Ask Assistant</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => navigation.navigate('VehiclesTab')}
              >
                <Text style={styles.secondaryButtonText}>Change Vehicle</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.emptyText}>
              No vehicle selected yet. Choose your vehicle from our curated official manual library to start asking questions.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('VehiclesTab')}
            >
              <Text style={styles.primaryButtonText}>Browse Official Vehicles</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>What You Can Ask</Text>
        {[
          'When should I change the engine oil and filter?',
          'What does the yellow engine warning light mean?',
          'What is the recommended cold tire pressure?',
          'How often should I check brake fluid and coolant levels?',
          'How do I reset the maintenance reminder?',
        ].map((q, idx) => (
          <View key={idx} style={styles.tipItem}>
            <Text style={styles.tipBullet}>•</Text>
            <Text style={styles.tipText}>{q}</Text>
          </View>
        ))}
      </View>

      <View style={styles.disclaimerBox}>
        <Text style={styles.disclaimerTitle}>Safety & Verification Notice</Text>
        <Text style={styles.disclaimerText}>
          Every answer cites the exact official manual and page number. For critical red warning indicators, always follow manufacturer stop instructions and consult a certified technician.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 16 },
  heroCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
  },
  heroBadge: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  heroSubtitle: {
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  vehicleMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: Colors.surfaceMuted,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  tipItem: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  tipBullet: {
    color: Colors.primaryLight,
    fontWeight: '800',
  },
  tipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  disclaimerBox: {
    backgroundColor: Colors.warningBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  disclaimerTitle: {
    color: Colors.warning,
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 4,
  },
  disclaimerText: {
    color: '#78350F',
    fontSize: 12,
    lineHeight: 18,
  },
});
