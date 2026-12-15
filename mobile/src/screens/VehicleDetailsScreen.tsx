import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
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
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerLightImpact } from '../utils/haptics';

export const VehicleDetailsScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { setSelectedVehicle } = useSelectedVehicle();
  const vehicleId: number = route.params?.vehicleId;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    try {
      setError(null);
      const [v, m] = await Promise.all([
        vehicleApi.getById(vehicleId),
        manualApi.getByVehicle(vehicleId),
      ]);
      setVehicle(v);
      setManuals(m);
      setSelectedVehicle(v);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [vehicleId, setSelectedVehicle]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleOpenManualUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Unable to Open Link', 'No application can open this PDF URL on your device.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Unable to Open Link', 'Could not launch the official manual link.');
    }
  };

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
        <Ionicons name="alert-circle-outline" size={36} color={Colors.danger} />
        <Text style={styles.errorText}>{error || 'Vehicle not found.'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadDetails}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadDetails();
          }}
          tintColor={Colors.accent}
          colors={[Colors.accent]}
        />
      }
    >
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
            {vehicle.fuelType ? <Text style={styles.fuel}>{vehicle.fuelType}</Text> : null}
          </View>
        </View>

        {vehicle.description ? <Text style={styles.desc}>{vehicle.description}</Text> : null}

        <View style={styles.actionStack}>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => {
              triggerLightImpact();
              navigation.navigate('ChatTab');
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Ask Your Car Assistant</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Ionicons name="swap-horizontal-outline" size={16} color="#E5E7EB" />
            <Text style={styles.backBtnText}>Change Vehicle</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Official Manuals Section */}
      <View style={[styles.sectionCard, Shadows.card]}>
        <Text style={styles.kicker}>OFFICIAL DOCUMENTATION</Text>
        <Text style={styles.sectionTitle}>Pre-loaded Manuals ({manuals.length})</Text>
        <Text style={styles.helperText}>
          Isolated to this vehicle and model year in the backend RAG vector store so specs are
          never mixed across vehicles.
        </Text>

        {manuals.map((m) => {
          const isIndexed = m.status === 'INDEXED';
          return (
            <View key={m.id} style={styles.manualItem}>
              <View style={styles.manualRow}>
                <View style={styles.pdfIcon}>
                  <Ionicons name="document-text-outline" size={18} color={Colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.manualTitle}>{m.title}</Text>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {m.fileName}
                  </Text>
                </View>
                <View style={styles.langBadge}>
                  <Text style={styles.langBadgeText}>{m.language.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.manualBottomRow}>
                <View style={styles.statusMetaRow}>
                  <View
                    style={[
                      styles.statusDot,
                      isIndexed ? styles.dotReady : styles.dotPending,
                    ]}
                  />
                  <Text style={styles.manualMeta}>
                    {isIndexed ? 'Indexed' : m.status}
                    {m.pageCount ? ` · ${m.pageCount} pages` : ''}
                    {m.chunkCount ? ` · ${m.chunkCount} chunks` : ''}
                  </Text>
                </View>
                {m.officialSourceUrl ? (
                  <TouchableOpacity
                    style={styles.openPdfBtn}
                    onPress={() => handleOpenManualUrl(m.officialSourceUrl!)}
                    hitSlop={8}
                  >
                    <Ionicons name="open-outline" size={14} color={Colors.accent} />
                    <Text style={styles.openPdfText}>Official PDF</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        })}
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
    gap: 12,
  },
  loadingText: { fontSize: 13, color: Colors.textSecondary },
  errorText: { color: Colors.danger, fontSize: 14, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  headerCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: 14,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vehicleBadgeIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FCA5A5',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  model: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  fuel: { fontSize: 13, color: '#D1D5DB', marginTop: 2 },
  desc: { fontSize: 13, color: '#D1D5DB', lineHeight: 20 },
  actionStack: { gap: 10, marginTop: 2 },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    minHeight: 48,
    paddingHorizontal: 18,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Radius.md,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  backBtnText: { color: '#E5E7EB', fontWeight: '600', fontSize: 13 },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.9,
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  helperText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 19,
  },
  manualItem: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: 13,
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
  fileName: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  langBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  langBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  manualBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  statusMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotReady: { backgroundColor: Colors.success },
  dotPending: { backgroundColor: Colors.warning },
  manualMeta: { fontSize: 12, color: Colors.textSecondary, flex: 1 },
  openPdfBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  openPdfText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
});
