import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  warning: string;
}

export const SafetyAlertBanner: React.FC<Props> = ({ warning }) => {
  return (
    <View style={styles.container} testID="safety-alert-banner">
      <Text style={styles.title}>Critical Automotive Safety Notice</Text>
      <Text style={styles.text}>{warning}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dangerBg,
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },
  title: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 12,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  text: {
    color: '#7F1D1D',
    fontSize: 12,
    lineHeight: 17,
  },
});
