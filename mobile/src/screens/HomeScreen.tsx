import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSelectedVehicle } from '../context/VehicleContext';
import { extractApiErrorMessage, vehicleApi } from '../services/api';
import { Vehicle } from '../types';
import { AutomotiveIllustration } from '../components/AutomotiveIllustration';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerLightImpact, triggerSelectionHaptic } from '../utils/haptics';

const QUICK_TOPICS: {
  label: string;
  question: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    label: 'Warning Lights',
    question: 'What does this dashboard warning light mean?',
    icon: 'warning-outline',
  },
  {
    label: 'Engine Oil',
    question: 'How do I check the engine oil level and what oil grade is recommended?',
    icon: 'water-outline',
  },
  {
    label: 'Tire Pressure',
    question: 'What is the recommended cold tire pressure?',
    icon: 'speedometer-outline',
  },
  {
    label: 'Maintenance',
    question: 'What is the recommended maintenance schedule?',
    icon: 'calendar-outline',
  },
];

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { selectedVehicle, setSelectedVehicle } = useSelectedVehicle();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');

  const loadVehicles = useCallback(async () => {
    try {
      setError(null);
      const data = await vehicleApi.getAll();
      setVehicles(data);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const brands = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort(),
    [vehicles]
  );

  const filteredVehicles = useMemo(
    () =>
      selectedBrand === 'ALL'
        ? vehicles
        : vehicles.filter((v) => v.brand === selectedBrand),
    [vehicles, selectedBrand]
  );

  const totalManuals = useMemo(
    () => vehicles.reduce((acc, v) => acc + v.totalManuals, 0),
    [vehicles]
  );

  const handleAskAssistant = (initialQuestion?: string) => {
    triggerLightImpact();
    if (!selectedVehicle) {
      navigation.navigate('VehiclesTab');
      return;
    }
    navigation.navigate('ChatTab', {
      screen: 'ChatHome',
      params: initialQuestion ? { initialQuestion } : undefined,
    });
  };

  const handleQuickSelectVehicle = (vehicle: Vehicle) => {
    triggerSelectionHaptic();
    setSelectedVehicle(vehicle);
  };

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
            loadVehicles();
          }}
          tintColor={Colors.accent}
          colors={[Colors.accent]}
        />
      }
    >
      {/* Active Vehicle / Telemetry Hero Card */}
      <AutomotiveIllustration
        vehicle={selectedVehicle}
        totalVehicles={vehicles.length}
        totalManuals={totalManuals}
      />

      {/* Primary Action CTA */}
      <TouchableOpacity
        style={[styles.primaryCta, Shadows.card]}
        onPress={() => handleAskAssistant()}
        activeOpacity={0.85}
      >
        <View style={styles.primaryCtaLeft}>
          <View style={styles.primaryCtaIcon}>
            <Ionicons name="chatbubble-ellipses" size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryCtaTitle}>
              {selectedVehicle
                ? `Ask About Your ${selectedVehicle.brand} ${selectedVehicle.model}`
                : 'Select a Vehicle & Ask Assistant'}
            </Text>
            <Text style={styles.primaryCtaSub}>
              {selectedVehicle
                ? `${selectedVehicle.year} official manual · Instant page-cited answers`
                : 'Choose your exact model & year for grounded answers'}
            </Text>
          </View>
        </View>
        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Quick Navigation Shortcuts */}
      <View style={styles.shortcutsRow}>
        <TouchableOpacity
          style={[styles.shortcutCard, Shadows.card]}
          onPress={() => navigation.navigate('VehiclesTab')}
          activeOpacity={0.8}
        >
          <View style={styles.shortcutIconBox}>
            <Ionicons name="car-sport-outline" size={20} color={Colors.accent} />
          </View>
          <Text style={styles.shortcutLabel}>Vehicles</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shortcutCard, Shadows.card]}
          onPress={() => navigation.navigate('ManualsTab')}
          activeOpacity={0.8}
        >
          <View style={styles.shortcutIconBox}>
            <Ionicons name="library-outline" size={20} color={Colors.accent} />
          </View>
          <Text style={styles.shortcutLabel}>Manuals</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shortcutCard, Shadows.card]}
          onPress={() =>
            navigation.navigate('ChatTab', { screen: 'ConversationHistory' })
          }
          activeOpacity={0.8}
        >
          <View style={styles.shortcutIconBox}>
            <Ionicons name="time-outline" size={20} color={Colors.accent} />
          </View>
          <Text style={styles.shortcutLabel}>History</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Vehicle Switcher */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionKicker}>GARAGE</Text>
            <Text style={styles.sectionTitle}>Switch Vehicle</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllBtn}
            onPress={() => navigation.navigate('VehiclesTab')}
            hitSlop={8}
          >
            <Text style={styles.seeAllText}>Full Catalog</Text>
            <Ionicons name="chevron-forward" size={15} color={Colors.accent} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={[styles.statusCard, Shadows.card]}>
            <ActivityIndicator size="small" color={Colors.accent} />
            <Text style={styles.statusText}>Loading official vehicle catalog...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <View style={styles.errorHeader}>
              <Ionicons name="cloud-offline-outline" size={18} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
            <View style={styles.errorActions}>
              <TouchableOpacity style={styles.retryBtn} onPress={loadVehicles}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.settingsLinkBtn}
                onPress={() => navigation.navigate('AboutTab')}
              >
                <Text style={styles.settingsLinkText}>Server Settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            {/* Horizontal Brand Pills */}
            {brands.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.brandPillsRow}
              >
                <TouchableOpacity
                  style={[styles.chip, selectedBrand === 'ALL' && styles.chipActive]}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedBrand('ALL');
                  }}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedBrand === 'ALL' && styles.chipTextActive,
                    ]}
                  >
                    All ({vehicles.length})
                  </Text>
                </TouchableOpacity>
                {brands.map((brand) => {
                  const active = selectedBrand === brand;
                  return (
                    <TouchableOpacity
                      key={brand}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedBrand(brand);
                      }}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {brand}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Horizontal Swipeable Vehicle Cards */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.vehicleCarousel}
            >
              {filteredVehicles.map((vehicle) => {
                const isSelected = selectedVehicle?.id === vehicle.id;
                return (
                  <TouchableOpacity
                    key={vehicle.id}
                    style={[
                      styles.vehicleCard,
                      Shadows.card,
                      isSelected && styles.vehicleCardSelected,
                    ]}
                    onPress={() => handleQuickSelectVehicle(vehicle)}
                    activeOpacity={0.82}
                  >
                    <View style={styles.vehicleCardTop}>
                      <Text style={styles.vehicleBrand}>{vehicle.brand}</Text>
                      <View
                        style={[
                          styles.yearBadge,
                          isSelected && styles.yearBadgeSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.yearText,
                            isSelected && styles.yearTextSelected,
                          ]}
                        >
                          {vehicle.year}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.vehicleModel} numberOfLines={1}>
                      {vehicle.model}
                    </Text>
                    <Text style={styles.vehicleMeta} numberOfLines={1}>
                      {vehicle.fuelType || 'Standard'} ·{' '}
                      {vehicle.availableLanguages.join('/').toUpperCase() || 'EN'}
                    </Text>

                    <View style={styles.vehicleCardFooter}>
                      <View
                        style={[
                          styles.statusDot,
                          vehicle.indexedManuals > 0 ? styles.dotReady : styles.dotPending,
                        ]}
                      />
                      <Text style={styles.vehicleStatus} numberOfLines={1}>
                        {vehicle.indexedManuals > 0
                          ? `${vehicle.indexedManuals} ready`
                          : `${vehicle.totalManuals} pending`}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={Colors.accent}
                          style={{ marginLeft: 'auto' }}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}
      </View>

      {/* Quick Ask Topics */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionKicker}>QUICK LOOKUP</Text>
            <Text style={styles.sectionTitle}>Common Questions</Text>
          </View>
        </View>
        <View style={styles.topicsGrid}>
          {QUICK_TOPICS.map((topic) => (
            <TouchableOpacity
              key={topic.label}
              style={[styles.topicCard, Shadows.card]}
              onPress={() => handleAskAssistant(topic.question)}
              activeOpacity={0.8}
            >
              <View style={styles.topicIcon}>
                <Ionicons name={topic.icon} size={18} color={Colors.accent} />
              </View>
              <Text style={styles.topicLabel}>{topic.label}</Text>
              <Text style={styles.topicHint} numberOfLines={2}>
                {topic.question}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Compact Safety Disclaimer */}
      <View style={styles.safetyFooter}>
        <Ionicons name="shield-checkmark-outline" size={16} color={Colors.textSecondary} />
        <Text style={styles.safetyFooterText}>
          Answers are strictly grounded in official OEM PDFs with page citations. For critical
          red warning indicators, stop safely and consult a certified technician.
        </Text>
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
  primaryCta: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    minHeight: 64,
  },
  primaryCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  primaryCtaIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  primaryCtaSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    marginTop: 2,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  shortcutCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shortcutIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionBlock: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionKicker: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.accent,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  errorCard: {
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: 10,
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: Colors.danger,
    lineHeight: 18,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 8,
  },
  retryBtn: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  settingsLinkBtn: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  settingsLinkText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  brandPillsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  vehicleCarousel: {
    gap: 10,
    paddingVertical: 2,
  },
  vehicleCard: {
    width: 196,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  vehicleCardSelected: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  vehicleCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  yearBadge: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  yearBadgeSelected: {
    backgroundColor: Colors.accentSoft,
  },
  yearText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  yearTextSelected: {
    color: Colors.accent,
  },
  vehicleModel: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  vehicleMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  vehicleCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotReady: { backgroundColor: Colors.success },
  dotPending: { backgroundColor: Colors.warning },
  vehicleStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  topicsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  topicCard: {
    width: '48.3%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  topicIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  topicHint: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  safetyFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  safetyFooterText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
});
