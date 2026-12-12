import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Colors, Layout } from '../theme/colors';

export interface NavItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'HomeTab', label: 'Home', icon: 'home-outline' },
  { key: 'VehiclesTab', label: 'My Vehicle', icon: 'car-sport-outline' },
  { key: 'ChatTab', label: 'Ask Assistant', icon: 'chatbubble-ellipses-outline' },
  { key: 'ManualsTab', label: 'Manual Library', icon: 'library-outline' },
  { key: 'AboutTab', label: 'About', icon: 'information-circle-outline' },
];

interface Props {
  activeRoute: string;
  onNavigate: (routeName: string) => void;
}

export const TopNavBar: React.FC<Props> = ({ activeRoute, onNavigate }) => {
  const { selectedVehicle } = useSelectedVehicle();

  return (
    <View style={styles.outer}>
      <View style={styles.inner}>
        {/* Brand Logo */}
        <TouchableOpacity
          style={styles.brandRow}
          onPress={() => onNavigate('HomeTab')}
          activeOpacity={0.8}
        >
          <View style={styles.logoMark}>
            <Ionicons name="car-sport" size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.brandName}>Car Manual Assistant</Text>
            <Text style={styles.brandTag}>OFFICIAL OEM RAG</Text>
          </View>
        </TouchableOpacity>

        {/* Center Navigation Links */}
        <View style={styles.linksRow}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.navButton, isActive && styles.navButtonActive]}
                onPress={() => onNavigate(item.key)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={item.icon}
                  size={15}
                  color={isActive ? Colors.accent : Colors.textSecondary}
                />
                <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Active Vehicle Context Pill */}
        <TouchableOpacity
          style={[styles.vehiclePill, selectedVehicle && styles.vehiclePillActive]}
          onPress={() => onNavigate('VehiclesTab')}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.vehicleDot,
              selectedVehicle ? styles.vehicleDotReady : styles.vehicleDotEmpty,
            ]}
          />
          <Text style={styles.vehiclePillText} numberOfLines={1}>
            {selectedVehicle
              ? `${selectedVehicle.brand} ${selectedVehicle.model} ${selectedVehicle.year}`
              : 'Select Vehicle'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    width: '100%',
  },
  inner: {
    maxWidth: Layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 24,
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  navButtonActive: {
    backgroundColor: Colors.accentSoft,
  },
  navLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  navLabelActive: {
    color: Colors.accent,
    fontWeight: '700',
  },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: 200,
  },
  vehiclePillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.borderStrong,
  },
  vehicleDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  vehicleDotReady: {
    backgroundColor: Colors.success,
  },
  vehicleDotEmpty: {
    backgroundColor: Colors.textSubtle,
  },
  vehiclePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
});
