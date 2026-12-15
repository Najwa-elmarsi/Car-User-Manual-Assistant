import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VehicleProvider } from './src/context/VehicleContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { loadSavedApiBaseUrl } from './src/services/api';
import { Colors } from './src/theme/colors';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadSavedApiBaseUrl()
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <View style={styles.splashLoader}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <VehicleProvider>
        <StatusBar style="dark" />
        <AppNavigator />
      </VehicleProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashLoader: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
