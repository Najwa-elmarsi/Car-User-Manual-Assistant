import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { extractApiErrorMessage, manualApi, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Manual, Vehicle } from '../types';
import { Colors, Layout, Shadows } from '../theme/colors';

export const VehicleDetailsScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { setSelectedVehicle } = useSelectedVehicle();
  const vehicleId: number = route.params?.vehicleId;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setError(null);
        const [v, m] = await Promise.all([
          vehicleApi.getById(vehicleId),
          manualApi.getByVehicle(vehicleId),
        ]);
        if (active) {
          setVehicle(v);
          setManuals(m);
          setSelectedVehicle(v);
        }
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [vehicleId, setSelectedVehicle]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Loading vehicle documentation...</Text>
      </View>
    );
  }

  if (error || !vehicle) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={34} color={Colors.danger} />
        <Text style={styles.errorText}>{error || 'Vehicle not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.inner}>
        {/* Vehicle Profile Card */}
        <View style={[styles.headerCard, Shadows.elevated]}>
          <View style={styles.topRow}>
            <View style={styles.vehicleBadgeIcon}>
              <Ionicons name="car-sport" size={26} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>{vehicle.brand}</Text>
              <Text style={styles.model}>
                {vehicle.model} ({vehicle.year})
              </Text>
              {vehicle.fuelType ? (
                <Text style={styles.fuel}>{vehicle.fuelType}</Text>
              ) : null}
            </View>
          </View>

          {vehicle.description ? <Text style={styles.desc}>{vehicle.description}</Text> : null}

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => navigation.navigate('ChatTab')}
              activeOpacity={0.85}
            >
              <Ionicons name="chatbubble-ellipses" size={17} color="#FFFFFF" />
              <Text style={styles.ctaText}>Ask Your Car Assistant</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backBtnText}>Change Vehicle</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Official Manuals Card */}
        <View style={[styles.sectionCard, Shadows.card]}>
          <Text style={styles.kicker}>OFFICIAL MANUFACTURER DOCUMENTATION</Text>
          <Text style={styles.sectionTitle}>Pre-loaded Manuals ({manuals.length})</Text>
          <Text style={styles.helperText}>
            These curated official manufacturer PDFs are isolated to this vehicle in the backend
            RAG vector store so specifications are never mixed across models or years.
          </Text>

          {manuals.map((m) => (
            <View key={m.id} style={styles.manualItem}>
              <View style={styles.manualRow}>
                <View style={styles.pdfIcon}>
                  <Ionicons name="document-text-outline" size={18} color={Colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.manualTitle}>{m.title}</Text>
                  <Text style={styles.fileName}>{m.fileName}</Text>
                </View>
                <View style={styles.langBadge}>
                  <Text style={styles.langBadgeText}>{m.language.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.manualBottomRow}>
                <Text style={styles.manualMeta}>
                  Status: {m.status}
                  {m.pageCount ? `  •  ${m.pageCount} pages` : ''}
                  {m.chunkCount ? `  •  ${m.chunkCount} chunks` : ''}
                </Text>
                {m.officialSourceUrl ? (
                  <TouchableOpacity
                    style={styles.openPdfBtn}
                    onPress={() => Linking.openURL(m.officialSourceUrl!)}
                  >
                    <Ionicons name="open-outline" size={13} color={Colors.accent} />
                    <Text style={styles.openPdfText}>Open Official PDF</Text>
                  </TouchableOpacity>
                ) : null}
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
  scrollContent: { paddingVertical: 20, paddingHorizontal: 16, paddingBottom: 40 },
  inner: { maxWidth: Layout.maxContentWidth, width: '100%', alignSelf: 'center', gap: 18 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  loadingText: { fontSize: 13, color: Colors.textSecondary },
  errorText: { color: Colors.danger, fontSize: 14, textAlign: 'center' },
  headerCard: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 20,
    gap: 14,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vehicleBadgeIcon: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 11, fontWeight: '700', color: '#FCA5A5', textTransform: 'uppercase', letterSpacing: 1 },
  model: { fontSize: 23, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  fuel: { fontSize: 13, color: '#D1D5DB', marginTop: 2 },
  desc: { fontSize: 13, color: '#D1D5DB', lineHeight: 20 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 20,
    flex: 1,
    minWidth: 200,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  backBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  backBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kicker: { fontSize: 11, fontWeight: '700', color: Colors.accent, letterSpacing: 0.9, marginBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  helperText: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, marginBottom: 14, lineHeight: 19 },
  manualItem: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  manualRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pdfIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  fileName: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  langBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  langBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  manualBottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  manualMeta: { fontSize: 12, color: Colors.textSecondary },
  openPdfBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  openPdfText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
});
