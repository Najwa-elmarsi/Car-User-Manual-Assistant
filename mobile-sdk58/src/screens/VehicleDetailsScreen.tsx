import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { extractApiErrorMessage, manualApi, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Manual, Vehicle } from '../types';
import { Colors } from '../theme/colors';

export const VehicleDetailsScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { setSelectedVehicle } = useSelectedVehicle();
  const vehicleId: number = route.params?.vehicleId;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setError(null);
        const [v, m] = await Promise.all([
          vehicleApi.getById(vehicleId),
          manualApi.getByVehicle(vehicleId),
        ]);
        if (active) {
          setVehicle(v);
          setManuals(m);
          setSelectedVehicle(v);
        }
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [vehicleId, setSelectedVehicle]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error || !vehicle) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Vehicle not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <Text style={styles.brand}>{vehicle.brand}</Text>
        <Text style={styles.model}>
          {vehicle.model} ({vehicle.year})
        </Text>
        {vehicle.fuelType ? <Text style={styles.fuel}>{vehicle.fuelType}</Text> : null}
        {vehicle.description ? <Text style={styles.desc}>{vehicle.description}</Text> : null}

        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.navigate('ChatTab')}
        >
          <Text style={styles.ctaText}>Open AI Manual Assistant</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Pre-loaded Official Manuals ({manuals.length})</Text>
        <Text style={styles.helperText}>
          These official manufacturer PDFs are pre-curated and indexed by the backend RAG system. Answers are strictly isolated to this vehicle.
        </Text>

        {manuals.map((m) => (
          <View key={m.id} style={styles.manualItem}>
            <View style={styles.manualRow}>
              <Text style={styles.manualTitle}>{m.title}</Text>
              <Text style={styles.langBadge}>{m.language.toUpperCase()}</Text>
            </View>
            <Text style={styles.manualMeta}>
              Type: {m.documentType} • Status: {m.status}
              {m.pageCount ? ` • ${m.pageCount} pages` : ''}
              {m.chunkCount ? ` • ${m.chunkCount} chunks` : ''}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorText: { color: Colors.danger, fontSize: 14 },
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  brand: { fontSize: 13, fontWeight: '700', color: Colors.primaryLight, textTransform: 'uppercase' },
  model: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  fuel: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  desc: { fontSize: 13, color: Colors.textSecondary, marginTop: 10, lineHeight: 19 },
  ctaButton: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  helperText: { fontSize: 12, color: Colors.textSecondary, marginTop: 4, marginBottom: 12, lineHeight: 17 },
  manualItem: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  manualRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  manualTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  langBadge: {
    backgroundColor: '#DBEAFE',
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  manualMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
});
