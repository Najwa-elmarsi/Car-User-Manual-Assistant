import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { Vehicle } from '../types';
import { Colors } from '../theme/colors';

export const VehicleSelectionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { selectedVehicle, setSelectedVehicle } = useSelectedVehicle();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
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

  const filtered = vehicles.filter((v) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${v.brand} ${v.model} ${v.year}`.toLowerCase().includes(q);
  });

  const handleSelect = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    navigation.navigate('VehicleDetails', { vehicleId: vehicle.id });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.statusText}>Loading curated vehicles...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by brand, model, or year (e.g. Ford, Rogue, 2023)..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          testID="vehicle-search-input"
        />
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadVehicles}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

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
        ListEmptyComponent={
          <Text style={styles.emptyText}>No vehicles match your search.</Text>
        }
        renderItem={({ item }) => {
          const isSelected = selectedVehicle?.id === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => handleSelect(item)}
              testID={`vehicle-card-${item.id}`}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.vehicleTitle}>
                  {item.brand} {item.model}
                </Text>
                <View style={styles.yearBadge}>
                  <Text style={styles.yearText}>{item.year}</Text>
                </View>
              </View>
              {item.fuelType ? <Text style={styles.fuelText}>{item.fuelType}</Text> : null}
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusPill,
                    item.indexedManuals > 0 ? styles.indexedPill : styles.pendingPill,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      item.indexedManuals > 0 ? styles.indexedText : styles.pendingText,
                    ]}
                  >
                    {item.indexedManuals > 0
                      ? `${item.indexedManuals} Manual(s) Ready`
                      : 'Pending Indexing'}
                  </Text>
                </View>
                <Text style={styles.langText}>
                  {item.availableLanguages.map((l) => l.toUpperCase()).join(' / ')}
                </Text>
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  statusText: { marginTop: 12, color: Colors.textSecondary, fontSize: 14 },
  searchBar: { padding: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchInput: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  listContent: { padding: 14, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardSelected: {
    borderColor: Colors.primaryLight,
    borderWidth: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vehicleTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  yearBadge: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  yearText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  fuelText: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  statusPill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  indexedPill: { backgroundColor: Colors.successBg },
  pendingPill: { backgroundColor: Colors.warningBg },
  statusPillText: { fontSize: 12, fontWeight: '600' },
  indexedText: { color: Colors.success },
  pendingText: { color: Colors.warning },
  langText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  errorBox: { margin: 14, padding: 14, borderRadius: 10, backgroundColor: Colors.dangerBg },
  errorText: { color: Colors.danger, fontSize: 13, marginBottom: 8 },
  retryButton: { alignSelf: 'flex-start', backgroundColor: Colors.danger, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6 },
  retryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  emptyText: { textAlign: 'center', color: Colors.textMuted, marginTop: 40, fontSize: 14 },
});
