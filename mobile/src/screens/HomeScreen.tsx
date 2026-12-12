import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSelectedVehicle } from '../context/VehicleContext';
import { extractApiErrorMessage, vehicleApi } from '../services/api';
import { Vehicle } from '../types';
import { AutomotiveIllustration } from '../components/AutomotiveIllustration';
import { Colors, Layout, Shadows } from '../theme/colors';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const isWide = width >= Layout.desktopBreakpoint;
  const { selectedVehicle, setSelectedVehicle } = useSelectedVehicle();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');

  useEffect(() => {
    let active = true;
    vehicleApi
      .getAll()
      .then((data) => {
        if (active) {
          setVehicles(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(extractApiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const brands = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort(),
    [vehicles]
  );

  const years = useMemo(() => {
    const scope =
      selectedBrand === 'ALL'
        ? vehicles
        : vehicles.filter((v) => v.brand === selectedBrand);
    return Array.from(new Set(scope.map((v) => v.year))).sort((a, b) => b - a);
  }, [vehicles, selectedBrand]);

  const filteredVehicles = useMemo(
    () =>
      vehicles.filter((v) => {
        if (selectedBrand !== 'ALL' && v.brand !== selectedBrand) return false;
        if (selectedYear !== 'ALL' && v.year !== selectedYear) return false;
        return true;
      }),
    [vehicles, selectedBrand, selectedYear]
  );

  const totalManuals = useMemo(
    () => vehicles.reduce((acc, v) => acc + v.totalManuals, 0),
    [vehicles]
  );

  const handlePrimaryCta = () => {
    if (selectedVehicle) {
      navigation.navigate('ChatTab');
    } else if (vehicles.length > 0) {
      navigation.navigate('VehiclesTab');
    } else {
      navigation.navigate('ChatTab');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inner}>
        {/* HERO SECTION */}
        <View style={[styles.heroGrid, isWide && styles.heroGridWide]}>
          <View style={[styles.heroCopy, isWide && styles.heroCopyWide]}>
            <View style={styles.eyebrowPill}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrowText}>OFFICIAL MANUFACTURER MANUALS</Text>
            </View>

            <Text style={[styles.heroHeadline, isWide && styles.heroHeadlineWide]}>
              Your vehicle. Your answers. One intelligent assistant.
            </Text>

            <Text style={styles.heroDescription}>
              Get instant, verifiable guidance on dashboard warning lights, maintenance schedules,
              fluid specifications, and controls — grounded strictly in official manufacturer
              owner&apos;s manuals with exact page citations.
            </Text>

            <View style={styles.ctaRow}>
              <TouchableOpacity
                style={styles.primaryCta}
                onPress={handlePrimaryCta}
                activeOpacity={0.85}
              >
                <Ionicons name="chatbubble-ellipses" size={17} color="#FFFFFF" />
                <Text style={styles.primaryCtaText}>Ask Your Car Assistant</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryCta}
                onPress={() => navigation.navigate('ManualsTab')}
                activeOpacity={0.8}
              >
                <Ionicons name="library-outline" size={16} color={Colors.textPrimary} />
                <Text style={styles.secondaryCtaText}>Manual Library</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.heroVisual, isWide && styles.heroVisualWide]}>
            <AutomotiveIllustration
              vehicle={selectedVehicle}
              totalVehicles={vehicles.length}
              totalManuals={totalManuals}
            />
          </View>
        </View>

        {/* ACTIVE VEHICLE BANNER OR SELECTION SECTION */}
        <View style={[styles.sectionCard, Shadows.card]}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionKicker}>STEP 1  •  VEHICLE CONTEXT</Text>
              <Text style={styles.sectionTitle}>Select Your Vehicle</Text>
              <Text style={styles.sectionSubtitle}>
                Choose your exact brand, model, and year so retrieval is strictly isolated to your
                vehicle&apos;s official manual.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.viewAllLink}
              onPress={() => navigation.navigate('VehiclesTab')}
            >
              <Text style={styles.viewAllText}>Full Catalog</Text>
              <Ionicons name="chevron-forward" size={15} color={Colors.accent} />
            </TouchableOpacity>
          </View>

          {/* Active Vehicle Card */}
          {selectedVehicle && (
            <View style={styles.activeVehicleCard}>
              <View style={styles.activeVehicleLeft}>
                <View style={styles.activeVehicleIcon}>
                  <Ionicons name="car-sport" size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.activeBadgeRow}>
                    <Text style={styles.activeBadgeLabel}>ACTIVE VEHICLE</Text>
                    <View style={styles.activeYearPill}>
                      <Text style={styles.activeYearText}>{selectedVehicle.year}</Text>
                    </View>
                  </View>
                  <Text style={styles.activeVehicleName}>
                    {selectedVehicle.brand} {selectedVehicle.model}
                  </Text>
                  <Text style={styles.activeVehicleMeta}>
                    {selectedVehicle.fuelType ? `${selectedVehicle.fuelType}  •  ` : ''}
                    {selectedVehicle.indexedManuals}/{selectedVehicle.totalManuals} manual(s)
                    indexed
                    {selectedVehicle.availableLanguages.length > 0
                      ? `  •  ${selectedVehicle.availableLanguages.join(' / ').toUpperCase()}`
                      : ''}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.askNowBtn}
                onPress={() => navigation.navigate('ChatTab')}
              >
                <Text style={styles.askNowText}>Ask Assistant</Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}

          {/* Brand & Year quick filters */}
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Colors.accent} />
              <Text style={styles.loadingText}>Loading official vehicle catalog...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="cloud-offline-outline" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <>
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Brand</Text>
                <View style={styles.chipRow}>
                  <TouchableOpacity
                    style={[styles.chip, selectedBrand === 'ALL' && styles.chipActive]}
                    onPress={() => {
                      setSelectedBrand('ALL');
                      setSelectedYear('ALL');
                    }}
                  >
                    <Text style={[styles.chipText, selectedBrand === 'ALL' && styles.chipTextActive]}>
                      All Brands
                    </Text>
                  </TouchableOpacity>
                  {brands.map((brand) => {
                    const active = selectedBrand === brand;
                    return (
                      <TouchableOpacity
                        key={brand}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => {
                          setSelectedBrand(brand);
                          setSelectedYear('ALL');
                        }}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {brand}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {years.length > 1 && (
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>Model Year</Text>
                  <View style={styles.chipRow}>
                    <TouchableOpacity
                      style={[styles.chip, selectedYear === 'ALL' && styles.chipActive]}
                      onPress={() => setSelectedYear('ALL')}
                    >
                      <Text
                        style={[styles.chipText, selectedYear === 'ALL' && styles.chipTextActive]}
                      >
                        All Years
                      </Text>
                    </TouchableOpacity>
                    {years.map((yr) => {
                      const active = selectedYear === yr;
                      return (
                        <TouchableOpacity
                          key={yr}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setSelectedYear(yr)}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {yr}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Compact Vehicle Selector Grid */}
              <View style={[styles.vehicleGrid, isWide && styles.vehicleGridWide]}>
                {filteredVehicles.map((vehicle) => {
                  const isSelected = selectedVehicle?.id === vehicle.id;
                  return (
                    <TouchableOpacity
                      key={vehicle.id}
                      style={[
                        styles.miniVehicleCard,
                        isWide && styles.miniVehicleCardWide,
                        isSelected && styles.miniVehicleCardSelected,
                      ]}
                      onPress={() => setSelectedVehicle(vehicle)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.miniTopRow}>
                        <Text style={styles.miniBrand}>{vehicle.brand}</Text>
                        <View style={[styles.miniYearBadge, isSelected && styles.miniYearSelected]}>
                          <Text
                            style={[
                              styles.miniYearText,
                              isSelected && styles.miniYearTextSelected,
                            ]}
                          >
                            {vehicle.year}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.miniModel}>{vehicle.model}</Text>
                      <Text style={styles.miniMeta} numberOfLines={1}>
                        {vehicle.fuelType || 'Standard'}
                        {'  •  '}
                        {vehicle.availableLanguages.join(' / ').toUpperCase() || 'EN'}
                      </Text>
                      <View style={styles.miniFooter}>
                        <View
                          style={[
                            styles.miniStatusDot,
                            vehicle.indexedManuals > 0 ? styles.dotReady : styles.dotPending,
                          ]}
                        />
                        <Text style={styles.miniStatusText}>
                          {vehicle.indexedManuals > 0
                            ? `${vehicle.indexedManuals} manual(s) ready`
                            : `${vehicle.totalManuals} manual(s) cataloged`}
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
              </View>
            </>
          )}
        </View>

        {/* TRUST & CAPABILITIES STRIP */}
        <View style={[styles.pillarsRow, isWide && styles.pillarsRowWide]}>
          {[
            {
              icon: 'book-outline' as const,
              title: 'Official Manuals Only',
              desc: 'Every answer comes strictly from manufacturer-published PDFs — never general guesswork.',
            },
            {
              icon: 'bookmark-outline' as const,
              title: 'Exact Page Citations',
              desc: 'Verify every recommendation directly against the manual title, section, and page number.',
            },
            {
              icon: 'shield-checkmark-outline' as const,
              title: 'Safety-First Guardrails',
              desc: 'Critical warning lights automatically surface manufacturer stop procedures and safety alerts.',
            },
          ].map((item) => (
            <View key={item.title} style={[styles.pillarCard, Shadows.card]}>
              <View style={styles.pillarIconBox}>
                <Ionicons name={item.icon} size={20} color={Colors.accent} />
              </View>
              <Text style={styles.pillarTitle}>{item.title}</Text>
              <Text style={styles.pillarDesc}>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingVertical: 24, paddingHorizontal: 16, paddingBottom: 40 },
  inner: {
    maxWidth: Layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 24,
  },
  heroGrid: {
    gap: 20,
  },
  heroGridWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },
  heroCopy: {
    gap: 14,
  },
  heroCopyWide: {
    flex: 1.25,
  },
  heroVisual: {
    width: '100%',
  },
  heroVisualWide: {
    flex: 1,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.9,
  },
  heroHeadline: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 35,
    letterSpacing: -0.6,
  },
  heroHeadlineWide: {
    fontSize: 38,
    lineHeight: 46,
  },
  heroDescription: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  secondaryCtaText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.9,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  viewAllLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.accent,
  },
  activeVehicleCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  activeVehicleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 220,
  },
  activeVehicleIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  activeBadgeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.8,
  },
  activeYearPill: {
    backgroundColor: Colors.surface,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeYearText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  activeVehicleName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  activeVehicleMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  askNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  askNowText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterGroup: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.surfaceMuted,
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
  vehicleGrid: {
    gap: 12,
  },
  vehicleGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  miniVehicleCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  miniVehicleCardWide: {
    width: '32%',
    minWidth: 240,
  },
  miniVehicleCardSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.accent,
    borderWidth: 1.5,
  },
  miniTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  miniYearBadge: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  miniYearSelected: {
    backgroundColor: Colors.accentSoft,
  },
  miniYearText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  miniYearTextSelected: {
    color: Colors.accent,
  },
  miniModel: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  miniMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  miniFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  miniStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotReady: { backgroundColor: Colors.success },
  dotPending: { backgroundColor: Colors.warning },
  miniStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    color: Colors.danger,
    flex: 1,
  },
  pillarsRow: {
    gap: 14,
  },
  pillarsRowWide: {
    flexDirection: 'row',
  },
  pillarCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  pillarIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  pillarDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
