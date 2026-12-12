import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

interface Props {
  warning: string;
}

export const SafetyAlertBanner: React.FC<Props> = ({ warning }) => {
  return (
    <View style={styles.container} testID="safety-alert-banner">
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="warning" size={14} color={Colors.accent} />
        </View>
        <Text style={styles.title}>Critical Automotive Safety Notice</Text>
      </View>
      <Text style={styles.text}>{warning}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  iconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  title: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  text: {
    color: '#7F1D1D',
    fontSize: 13,
    lineHeight: 19,
  },
});
