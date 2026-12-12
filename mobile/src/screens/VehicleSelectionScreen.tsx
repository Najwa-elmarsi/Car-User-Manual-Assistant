import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Vehicle } from '../types';
import { Colors, Layout, Shadows } from '../theme/colors';

export const VehicleSelectionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const isWide = width >= Layout.desktopBreakpoint;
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (selectedBrand !== 'ALL' && v.brand !== selectedBrand) return false;
      if (selectedYear !== 'ALL' && v.year !== selectedYear) return false;
      if (selectedFuel !== 'ALL' && v.fuelType !== selectedFuel) return false;
      if (!q) return true;
      return `${v.brand} ${v.model} ${v.year} ${v.fuelType ?? ''}`.toLowerCase().includes(q);
    });
  }, [vehicles, searchQuery, selectedBrand, selectedYear, selectedFuel]);

  const handleSelect = (vehicle: Vehicle) => {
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadVehicles();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrapper}>
            {/* Page intro */}
            <View style={styles.pageHeader}>
              <Text style={styles.kicker}>MY VEHICLE</Text>
              <Text style={styles.pageTitle}>Official Vehicle Catalog</Text>
              <Text style={styles.pageSubtitle}>
                Select your brand, model, year, and engine version. All AI answers are strictly
                scoped to the selected vehicle&apos;s official manuals.
              </Text>
            </View>

            {/* Selected vehicle highlight card */}
            {selectedVehicle && (
              <View style={[styles.selectedBanner, Shadows.card]}>
                <View style={styles.selectedBannerLeft}>
                  <View style={styles.selectedIconCircle}>
                    <Ionicons name="car-sport" size={20} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.selectedBannerKicker}>CURRENTLY SELECTED FOR RAG</Text>
                    <Text style={styles.selectedBannerTitle}>
                      {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
                    </Text>
                    {selectedVehicle.fuelType ? (
                      <Text style={styles.selectedBannerMeta}>{selectedVehicle.fuelType}</Text>
                    ) : null}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.selectedAskBtn}
                  onPress={() => navigation.navigate('ChatTab')}
                >
                  <Text style={styles.selectedAskBtnText}>Ask Assistant</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}

            {/* Search & Filters panel */}
            <View style={[styles.filterCard, Shadows.card]}>
              <View style={styles.searchInputRow}>
                <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by brand, model, year, or engine (e.g. Ford, Rogue, 2023)..."
                  placeholderTextColor={Colors.textSubtle}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  testID="vehicle-search-input"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color={Colors.textSubtle} />
                  </TouchableOpacity>
                )}
              </View>

              {brands.length > 0 && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterLabel}>Brand</Text>
                  <View style={styles.chipRow}>
                    <TouchableOpacity
                      style={[styles.chip, selectedBrand === 'ALL' && styles.chipActive]}
                      onPress={() => setSelectedBrand('ALL')}
                    >
                      <Text
                        style={[styles.chipText, selectedBrand === 'ALL' && styles.chipTextActive]}
                      >
                        All
                      </Text>
                    </TouchableOpacity>
                    {brands.map((brand) => (
                      <TouchableOpacity
                        key={brand}
                        style={[styles.chip, selectedBrand === brand && styles.chipActive]}
                        onPress={() => setSelectedBrand(brand)}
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
                  </View>
                </View>
              )}

              <View style={[styles.inlineFilters, isWide && styles.inlineFiltersWide]}>
                {years.length > 0 && (
                  <View style={styles.filterSection}>
                    <Text style={styles.filterLabel}>Model Year</Text>
                    <View style={styles.chipRow}>
                      <TouchableOpacity
                        style={[styles.chip, selectedYear === 'ALL' && styles.chipActive]}
                        onPress={() => setSelectedYear('ALL')}
                      >
                        <Text
                          style={[styles.chipText, selectedYear === 'ALL' && styles.chipTextActive]}
                        >
                          All
                        </Text>
                      </TouchableOpacity>
                      {years.map((yr) => (
                        <TouchableOpacity
                          key={yr}
                          style={[styles.chip, selectedYear === yr && styles.chipActive]}
                          onPress={() => setSelectedYear(yr)}
                        >
                          <Text
                            style={[styles.chipText, selectedYear === yr && styles.chipTextActive]}
                          >
                            {yr}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {fuels.length > 0 && (
                  <View style={styles.filterSection}>
                    <Text style={styles.filterLabel}>Engine / Powertrain</Text>
                    <View style={styles.chipRow}>
                      <TouchableOpacity
                        style={[styles.chip, selectedFuel === 'ALL' && styles.chipActive]}
                        onPress={() => setSelectedFuel('ALL')}
                      >
                        <Text
                          style={[styles.chipText, selectedFuel === 'ALL' && styles.chipTextActive]}
                        >
                          All
                        </Text>
                      </TouchableOpacity>
                      {fuels.map((f) => (
                        <TouchableOpacity
                          key={f}
                          style={[styles.chip, selectedFuel === f && styles.chipActive]}
                          onPress={() => setSelectedFuel(f)}
                        >
                          <Text
                            style={[styles.chipText, selectedFuel === f && styles.chipTextActive]}
                          >
                            {f}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>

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

            <Text style={styles.resultCount}>
              Showing {filtered.length} of {vehicles.length} vehicle(s)
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="car-outline" size={36} color={Colors.textSubtle} />
            <Text style={styles.emptyTitle}>No matching vehicles</Text>
            <Text style={styles.emptyText}>
              Try clearing your search or selecting a different brand or model year.
            </Text>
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
                <View style={styles.cardIcon}>
                  <Ionicons
                    name="car-sport-outline"
                    size={22}
                    color={isSelected ? Colors.accent : Colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.vehicleTitle}>
                      {item.brand} {item.model}
                    </Text>
                    <View style={[styles.yearBadge, isSelected && styles.yearBadgeSelected]}>
                      <Text style={styles.yearText}>{item.year}</Text>
                    </View>
                  </View>
                  {item.fuelType ? (
                    <Text style={styles.fuelText}>{item.fuelType}</Text>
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
                      : `${item.totalManuals} Manual(s) Pending Indexing`}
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  statusText: { color: Colors.textSecondary, fontSize: 14 },
  listContent: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
    maxWidth: Layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 12,
  },
  headerWrapper: { gap: 16, marginBottom: 4 },
  pageHeader: { gap: 4 },
  kicker: { fontSize: 11, fontWeight: '700', color: Colors.accent, letterSpacing: 1 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: Colors.textSecondary, lineHeight: 21 },
  selectedBanner: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  selectedBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 200,
  },
  selectedIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBannerKicker: { fontSize: 10, fontWeight: '700', color: '#FCA5A5', letterSpacing: 0.9 },
  selectedBannerTitle: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  selectedBannerMeta: { fontSize: 12, color: '#D1D5DB', marginTop: 1 },
  selectedAskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  selectedAskBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  filterCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  inlineFilters: { gap: 12 },
  inlineFiltersWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  filterSection: { gap: 6 },
  filterLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  resultCount: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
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
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  vehicleTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, flex: 1 },
  yearBadge: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  yearBadgeSelected: { backgroundColor: Colors.accent },
  yearText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  fuelText: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  descText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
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
    borderRadius: 12,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: 10,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { color: Colors.danger, fontSize: 13, flex: 1 },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptyText: { textAlign: 'center', color: Colors.textMuted, fontSize: 13, maxWidth: 320 },
});
