import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Vehicle } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerSelectionHaptic } from '../utils/haptics';

export const VehicleSelectionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { selectedVehicle, setSelectedVehicle } = useSelectedVehicle();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [selectedFuel, setSelectedFuel] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const years = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.year))).sort((a, b) => b - a),
    [vehicles]
  );

  const fuels = useMemo(
    () =>
      Array.from(
        new Set(vehicles.map((v) => v.fuelType).filter((f): f is string => Boolean(f)))
      ).sort(),
    [vehicles]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedBrand !== 'ALL' ||
    selectedYear !== 'ALL' ||
    selectedFuel !== 'ALL';

  const resetFilters = () => {
    triggerSelectionHaptic();
    setSearchQuery('');
    setSelectedBrand('ALL');
    setSelectedYear('ALL');
    setSelectedFuel('ALL');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (selectedBrand !== 'ALL' && v.brand !== selectedBrand) return false;
      if (selectedYear !== 'ALL' && v.year !== selectedYear) return false;
      if (selectedFuel !== 'ALL' && v.fuelType !== selectedFuel) return false;
      if (!q) return true;
      return `${v.brand} ${v.model} ${v.year} ${v.fuelType ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [vehicles, searchQuery, selectedBrand, selectedYear, selectedFuel]);

  const handleSelect = (vehicle: Vehicle) => {
    triggerSelectionHaptic();
    setSelectedVehicle(vehicle);
    navigation.navigate('VehicleDetails', { vehicleId: vehicle.id });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.statusText}>Loading official vehicle catalog...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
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
        ListHeaderComponent={
          <View style={styles.headerWrapper}>
            {/* Active Vehicle Quick Banner */}
            {selectedVehicle && (
              <View style={[styles.selectedBanner, Shadows.card]}>
                <View style={styles.selectedBannerLeft}>
                  <View style={styles.selectedIconCircle}>
                    <Ionicons name="car-sport" size={18} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.selectedBannerKicker}>ACTIVE VEHICLE</Text>
                    <Text style={styles.selectedBannerTitle} numberOfLines={1}>
                      {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.selectedAskBtn}
                  onPress={() => navigation.navigate('ChatTab')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.selectedAskBtnText}>Ask</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}

            {/* Search Input */}
            <View style={[styles.searchInputRow, Shadows.card]}>
              <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search brand, model, year, or engine..."
                placeholderTextColor={Colors.textSubtle}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                autoCorrect={false}
                testID="vehicle-search-input"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color={Colors.textSubtle} />
                </TouchableOpacity>
              )}
            </View>

            {/* Horizontal Scrollable Filters */}
            {brands.length > 0 && (
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Brand</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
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
                      All
                    </Text>
                  </TouchableOpacity>
                  {brands.map((brand) => (
                    <TouchableOpacity
                      key={brand}
                      style={[styles.chip, selectedBrand === brand && styles.chipActive]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedBrand(brand);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedBrand === brand && styles.chipTextActive,
                        ]}
                      >
                        {brand}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {years.length > 1 && (
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Model Year</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  <TouchableOpacity
                    style={[styles.chip, selectedYear === 'ALL' && styles.chipActive]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedYear('ALL');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedYear === 'ALL' && styles.chipTextActive,
                      ]}
                    >
                      All
                    </Text>
                  </TouchableOpacity>
                  {years.map((yr) => (
                    <TouchableOpacity
                      key={yr}
                      style={[styles.chip, selectedYear === yr && styles.chipActive]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedYear(yr);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedYear === yr && styles.chipTextActive,
                        ]}
                      >
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {fuels.length > 1 && (
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Powertrain</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  <TouchableOpacity
                    style={[styles.chip, selectedFuel === 'ALL' && styles.chipActive]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedFuel('ALL');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedFuel === 'ALL' && styles.chipTextActive,
                      ]}
                    >
                      All
                    </Text>
                  </TouchableOpacity>
                  {fuels.map((f) => (
                    <TouchableOpacity
                      key={f}
                      style={[styles.chip, selectedFuel === f && styles.chipActive]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedFuel(f);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedFuel === f && styles.chipTextActive,
                        ]}
                      >
                        {f}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {error ? (
              <View style={styles.errorBox}>
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={18} color={Colors.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
                <TouchableOpacity style={styles.retryButton} onPress={loadVehicles}>
                  <Text style={styles.retryText}>Retry Connection</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.resultRow}>
              <Text style={styles.resultCount}>
                {filtered.length} of {vehicles.length} vehicle(s)
              </Text>
              {hasActiveFilters && (
                <TouchableOpacity onPress={resetFilters} hitSlop={8}>
                  <Text style={styles.resetText}>Reset filters</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="car-outline" size={38} color={Colors.textSubtle} />
            <Text style={styles.emptyTitle}>No matching vehicles</Text>
            <Text style={styles.emptyText}>
              Try clearing your search or selecting a different brand or model year.
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity style={styles.emptyResetBtn} onPress={resetFilters}>
                <Text style={styles.emptyResetText}>Reset Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isSelected = selectedVehicle?.id === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, Shadows.card, isSelected && styles.cardSelected]}
              onPress={() => handleSelect(item)}
              testID={`vehicle-card-${item.id}`}
              activeOpacity={0.82}
            >
              <View style={styles.cardTopRow}>
                <View style={[styles.cardIcon, isSelected && styles.cardIconSelected]}>
                  <Ionicons
                    name="car-sport"
                    size={21}
                    color={isSelected ? Colors.accent : Colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.vehicleTitle} numberOfLines={1}>
                      {item.brand} {item.model}
                    </Text>
                    <View style={[styles.yearBadge, isSelected && styles.yearBadgeSelected]}>
                      <Text style={styles.yearText}>{item.year}</Text>
                    </View>
                  </View>
                  {item.fuelType ? (
                    <Text style={styles.fuelText} numberOfLines={1}>
                      {item.fuelType}
                    </Text>
                  ) : null}
                </View>
              </View>

              {item.description ? (
                <Text style={styles.descText} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}

              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusPill,
                    item.indexedManuals > 0 ? styles.indexedPill : styles.pendingPill,
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      item.indexedManuals > 0 ? styles.dotSuccess : styles.dotWarning,
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      item.indexedManuals > 0 ? styles.indexedText : styles.pendingText,
                    ]}
                  >
                    {item.indexedManuals > 0
                      ? `${item.indexedManuals} Manual(s) Ready`
                      : `${item.totalManuals} Pending`}
                  </Text>
                </View>

                <View style={styles.cardRightMeta}>
                  <Text style={styles.langText}>
                    {item.availableLanguages.map((l) => l.toUpperCase()).join(' / ')}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textSubtle} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  statusText: { color: Colors.textSecondary, fontSize: 14 },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  headerWrapper: { gap: Spacing.md, marginBottom: Spacing.xs },
  selectedBanner: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  selectedIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBannerKicker: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FCA5A5',
    letterSpacing: 0.8,
  },
  selectedBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  selectedAskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    minHeight: 40,
  },
  selectedAskBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    paddingVertical: 10,
  },
  filterGroup: { gap: 6 },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipRow: { gap: 8, paddingVertical: 1 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultCount: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  resetText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardSelected: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconSelected: {
    backgroundColor: Colors.accentSoft,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  vehicleTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, flex: 1 },
  yearBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  yearBadgeSelected: { backgroundColor: Colors.accent },
  yearText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  fuelText: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  descText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  indexedPill: { backgroundColor: Colors.successBg, borderColor: Colors.successBorder },
  pendingPill: { backgroundColor: Colors.warningBg, borderColor: Colors.warningBorder },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  dotSuccess: { backgroundColor: Colors.success },
  dotWarning: { backgroundColor: Colors.warning },
  statusPillText: { fontSize: 12, fontWeight: '600' },
  indexedText: { color: Colors.success },
  pendingText: { color: Colors.warning },
  cardRightMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  langText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  errorBox: {
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: 10,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { color: Colors.danger, fontSize: 13, flex: 1, lineHeight: 18 },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 44, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptyText: {
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: 13,
    paddingHorizontal: 24,
    lineHeight: 19,
  },
  emptyResetBtn: {
    marginTop: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  emptyResetText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
