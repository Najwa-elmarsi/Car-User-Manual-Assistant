import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Vehicle } from '../types';
import { Colors, Shadows } from '../theme/colors';

interface Props {
  vehicle: Vehicle | null;
  totalVehicles: number;
  totalManuals: number;
}

/**
 * Minimalist automotive telemetry & vehicle silhouette visual card.
 * Designed with clean geometric lines, dark obsidian contrast, and subtle crimson accents.
 */
export const AutomotiveIllustration: React.FC<Props> = ({
  vehicle,
  totalVehicles,
  totalManuals,
}) => {
  return (
    <View style={[styles.panel, Shadows.elevated]}>
      {/* Top precision status bar */}
      <View style={styles.topStrip}>
        <View style={styles.liveDotRow}>
          <View style={styles.crimsonDot} />
          <Text style={styles.stripLabel}>OEM KNOWLEDGE ENGINE</Text>
        </View>
        <Text style={styles.stripCode}>RAG v2.0</Text>
      </View>

      {/* Minimalist Automotive Visual Stage */}
      <View style={styles.stage}>
        <View style={styles.horizonLine} />
        <View style={styles.carBadgeRing}>
          <View style={styles.carBadgeInner}>
            <Ionicons name="car-sport" size={48} color="#FFFFFF" />
          </View>
        </View>
        <View style={styles.accentBar} />
        <Text style={styles.stageTitle}>
          {vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Select Your Vehicle'}
        </Text>
        <Text style={styles.stageSubtitle}>
          {vehicle
            ? `${vehicle.year}${vehicle.fuelType ? `  •  ${vehicle.fuelType}` : ''}  •  Isolated Manual Context`
            : 'Verified manufacturer documentation ready for precision lookup'}
        </Text>
      </View>

      {/* Bottom telemetry metrics */}
      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Ionicons name="car-outline" size={16} color="#D1D5DB" />
          <Text style={styles.metricValue}>{totalVehicles || '—'}</Text>
          <Text style={styles.metricLabel}>Vehicles</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Ionicons name="book-outline" size={16} color="#D1D5DB" />
          <Text style={styles.metricValue}>{totalManuals || '—'}</Text>
          <Text style={styles.metricLabel}>OEM Manuals</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.accent} />
          <Text style={styles.metricValue}>100%</Text>
          <Text style={styles.metricLabel}>Page Cited</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1F2937',
    overflow: 'hidden',
  },
  topStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  crimsonDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  stripLabel: {
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  stripCode: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  stage: {
    alignItems: 'center',
    paddingVertical: 14,
    position: 'relative',
  },
  horizonLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 56,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  carBadgeRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  carBadgeInner: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentBar: {
    width: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    marginBottom: 12,
  },
  stageTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  stageSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
});
