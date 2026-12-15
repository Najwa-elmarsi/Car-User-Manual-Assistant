import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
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
import { extractApiErrorMessage, manualApi, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Manual, Vehicle } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerLightImpact, triggerSelectionHaptic } from '../utils/haptics';

interface EnrichedManual extends Manual {
  vehicle?: Vehicle;
}

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  fr: 'French',
};

export const ManualLibraryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { setSelectedVehicle } = useSelectedVehicle();

  const [manuals, setManuals] = useState<EnrichedManual[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');
  const [selectedLang, setSelectedLang] = useState<string>('ALL');

  const loadLibrary = useCallback(async () => {
    try {
      setError(null);
      const [manualList, vehicleList] = await Promise.all([
        manualApi.getAll(),
        vehicleApi.getAll(),
      ]);
      const vehicleMap = new Map<number, Vehicle>(vehicleList.map((v) => [v.id, v]));
      const enriched = manualList.map((m) => ({
        ...m,
        vehicle: vehicleMap.get(m.vehicleId),
      }));
      setManuals(enriched);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const brands = useMemo(
    () =>
      Array.from(
        new Set(manuals.map((m) => m.vehicle?.brand).filter((b): b is string => Boolean(b)))
      ).sort(),
    [manuals]
  );

  const years = useMemo(
    () =>
      Array.from(
        new Set(manuals.map((m) => m.vehicle?.year).filter((y): y is number => Boolean(y)))
      ).sort((a, b) => b - a),
    [manuals]
  );

  const languages = useMemo(
    () => Array.from(new Set(manuals.map((m) => m.language.toLowerCase()))).sort(),
    [manuals]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedBrand !== 'ALL' ||
    selectedYear !== 'ALL' ||
    selectedLang !== 'ALL';

  const resetFilters = () => {
    triggerSelectionHaptic();
    setSearchQuery('');
    setSelectedBrand('ALL');
    setSelectedYear('ALL');
    setSelectedLang('ALL');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return manuals.filter((m) => {
      if (selectedBrand !== 'ALL' && m.vehicle?.brand !== selectedBrand) return false;
      if (selectedYear !== 'ALL' && m.vehicle?.year !== selectedYear) return false;
      if (selectedLang !== 'ALL' && m.language.toLowerCase() !== selectedLang) return false;
      if (!q) return true;
      const haystack = [
        m.title,
        m.fileName,
        m.vehicle?.brand ?? '',
        m.vehicle?.model ?? '',
        m.vehicle?.year?.toString() ?? '',
        m.language,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [manuals, searchQuery, selectedBrand, selectedYear, selectedLang]);

  const handleAskWithManual = (item: EnrichedManual) => {
    triggerLightImpact();
    if (item.vehicle) {
      setSelectedVehicle(item.vehicle);
    }
    navigation.navigate('ChatTab');
  };

  const handleOpenManual = async (item: EnrichedManual) => {
    if (!item.officialSourceUrl) {
      return;
    }
    try {
      const supported = await Linking.canOpenURL(item.officialSourceUrl);
      if (!supported) {
        Alert.alert('Unable to Open Link', 'No application can open this PDF URL on your device.');
        return;
      }
      await Linking.openURL(item.officialSourceUrl);
    } catch {
      Alert.alert('Unable to Open Link', 'Could not launch the official manual link.');
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.statusText}>Loading official manual library...</Text>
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
              loadLibrary();
            }}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrapper}>
            {/* Search Input */}
            <View style={[styles.searchRow, Shadows.card]}>
              <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search manuals by brand, model, or PDF..."
                placeholderTextColor={Colors.textSubtle}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                autoCorrect={false}
                testID="manual-library-search-input"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color={Colors.textSubtle} />
                </TouchableOpacity>
              )}
            </View>

            {/* Horizontal Filter Strips */}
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

            {languages.length > 1 && (
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Language</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  <TouchableOpacity
                    style={[styles.chip, selectedLang === 'ALL' && styles.chipActive]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedLang('ALL');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedLang === 'ALL' && styles.chipTextActive,
                      ]}
                    >
                      All
                    </Text>
                  </TouchableOpacity>
                  {languages.map((lang) => (
                    <TouchableOpacity
                      key={lang}
                      style={[styles.chip, selectedLang === lang && styles.chipActive]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedLang(lang);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedLang === lang && styles.chipTextActive,
                        ]}
                      >
                        {LANGUAGE_LABELS[lang] || lang.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={loadLibrary}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.countRow}>
              <Text style={styles.countText}>
                {filtered.length} official manual(s)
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
            <Ionicons name="library-outline" size={38} color={Colors.textSubtle} />
            <Text style={styles.emptyTitle}>No manuals match your filters</Text>
            <Text style={styles.emptySubtitle}>
              Adjust your brand, year, or search filter to explore available manufacturer manuals.
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity style={styles.emptyResetBtn} onPress={resetFilters}>
                <Text style={styles.emptyResetText}>Reset Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const langCode = item.language.toLowerCase();
          const isIndexed = item.status === 'INDEXED';
          return (
            <View style={[styles.card, Shadows.card]}>
              <View style={styles.cardHeader}>
                <View style={styles.brandBadge}>
                  <Text style={styles.brandBadgeText}>
                    {item.vehicle?.brand ?? 'Manufacturer'}
                  </Text>
                </View>
                <View style={styles.headerBadgesRight}>
                  {item.vehicle?.year ? (
                    <View style={styles.yearChip}>
                      <Text style={styles.yearChipText}>{item.vehicle.year}</Text>
                    </View>
                  ) : null}
                  <View style={styles.langChip}>
                    <Text style={styles.langChipText}>
                      {LANGUAGE_LABELS[langCode] || item.language.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.cardModel}>
                {item.vehicle ? `${item.vehicle.brand} ${item.vehicle.model}` : item.title}
              </Text>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>

              <View style={styles.pdfRow}>
                <Ionicons name="document-text-outline" size={14} color={Colors.accent} />
                <Text style={styles.pdfName} numberOfLines={1}>
                  {item.fileName}
                </Text>
              </View>

              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusPill,
                    isIndexed ? styles.statusIndexed : styles.statusPending,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      isIndexed ? styles.textIndexed : styles.textPending,
                    ]}
                  >
                    {isIndexed ? 'Indexed for AI' : item.status}
                  </Text>
                </View>
                {item.pageCount ? (
                  <Text style={styles.pagesText}>{item.pageCount} pages</Text>
                ) : null}
              </View>

              <View style={styles.cardActions}>
                {item.officialSourceUrl ? (
                  <TouchableOpacity
                    style={styles.openBtn}
                    onPress={() => handleOpenManual(item)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="open-outline" size={15} color={Colors.textPrimary} />
                    <Text style={styles.openBtnText}>View PDF</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.askBtn}
                  onPress={() => handleAskWithManual(item)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.askBtnText}>Ask AI</Text>
                </TouchableOpacity>
              </View>
            </View>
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
    gap: 10,
  },
  statusText: { color: Colors.textSecondary, fontSize: 14 },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  headerWrapper: { gap: Spacing.md, marginBottom: Spacing.xs },
  searchRow: {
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
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary, paddingVertical: 10 },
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
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  resetText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerBadgesRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  yearChip: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  yearChipText: { color: Colors.accent, fontSize: 11, fontWeight: '700' },
  langChip: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  langChipText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },
  cardModel: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  cardTitle: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  pdfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pdfName: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500', flex: 1 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusPill: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
  },
  statusIndexed: { backgroundColor: Colors.successBg, borderColor: Colors.successBorder },
  statusPending: { backgroundColor: Colors.warningBg, borderColor: Colors.warningBorder },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  textIndexed: { color: Colors.success },
  textPending: { color: Colors.warning },
  pagesText: { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  openBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceMuted,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  openBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  askBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    minHeight: 44,
    borderRadius: Radius.md,
  },
  askBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  errorBox: {
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: 8,
  },
  errorText: { color: Colors.danger, fontSize: 13 },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 44, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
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
