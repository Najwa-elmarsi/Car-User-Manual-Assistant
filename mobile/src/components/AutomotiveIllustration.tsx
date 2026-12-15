import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Vehicle } from '../types';
import { Colors, Radius, Shadows } from '../theme/colors';

interface Props {
  vehicle: Vehicle | null;
  totalVehicles: number;
  totalManuals: number;
}

/**
 * Compact, smartphone-proportioned automotive telemetry & active vehicle card.
 */
export const AutomotiveIllustration: React.FC<Props> = ({
  vehicle,
  totalVehicles,
  totalManuals,
}) => {
  return (
    <View style={[styles.panel, Shadows.elevated]}>
      <View style={styles.topStrip}>
        <View style={styles.liveDotRow}>
          <View style={styles.crimsonDot} />
          <Text style={styles.stripLabel}>OEM KNOWLEDGE ENGINE</Text>
        </View>
        <View style={styles.versionPill}>
          <Text style={styles.stripCode}>RAG v2.0</Text>
        </View>
      </View>

      <View style={styles.stageRow}>
        <View style={styles.carBadgeRing}>
          <View style={styles.carBadgeInner}>
            <Ionicons name="car-sport" size={30} color="#FFFFFF" />
          </View>
        </View>
        <View style={styles.stageInfo}>
          <Text style={styles.stageKicker}>
            {vehicle ? 'ACTIVE VEHICLE CONTEXT' : 'NO VEHICLE SELECTED'}
          </Text>
          <Text style={styles.stageTitle} numberOfLines={1}>
            {vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Select Your Vehicle'}
          </Text>
          <Text style={styles.stageSubtitle} numberOfLines={2}>
            {vehicle
              ? `${vehicle.year}${vehicle.fuelType ? ` · ${vehicle.fuelType}` : ''} · ${vehicle.indexedManuals}/${vehicle.totalManuals} manual(s)`
              : 'Choose a model below for strict manual isolation'}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricValue}>{totalVehicles || '—'}</Text>
          <Text style={styles.metricLabel}>Vehicles</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Text style={styles.metricValue}>{totalManuals || '—'}</Text>
          <Text style={styles.metricLabel}>OEM Manuals</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Text style={[styles.metricValue, { color: '#FCA5A5' }]}>100%</Text>
          <Text style={styles.metricLabel}>Page Cited</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1F2937',
    gap: 16,
  },
  topStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  crimsonDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.accent,
  },
  stripLabel: {
    color: '#D1D5DB',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  versionPill: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stripCode: {
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: '700',
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  carBadgeRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carBadgeInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageInfo: {
    flex: 1,
    gap: 2,
  },
  stageKicker: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  stageTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  stageSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    lineHeight: 17,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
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
    width: StyleSheet.hairlineWidth,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
});
