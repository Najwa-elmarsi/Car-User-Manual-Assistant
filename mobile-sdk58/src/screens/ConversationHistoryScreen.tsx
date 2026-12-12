import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { conversationApi, extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { ConversationSummary } from '../types';
import { Colors } from '../theme/colors';

export const ConversationHistoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { setSelectedVehicle } = useSelectedVehicle();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setError(null);
      const data = await conversationApi.getAll();
      setConversations(data);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleOpen = async (item: ConversationSummary) => {
    try {
      const vehicle = await vehicleApi.getById(item.vehicleId);
      setSelectedVehicle(vehicle);
      navigation.navigate('ChatTab', { conversationId: item.id });
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Conversation', 'Remove this conversation from history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await conversationApi.delete(id);
            setConversations((prev) => prev.filter((c) => c.id !== id));
          } catch (err) {
            setError(extractApiErrorMessage(err));
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHistory();
            }}
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No conversations yet. Select a vehicle and ask your first question!</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => handleOpen(item)}>
            <View style={styles.row}>
              <Text style={styles.vehicleBadge}>{item.vehicleDisplayName}</Text>
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.meta}>
              {item.messageCount} message(s) • Updated {new Date(item.updatedAt).toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 14, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  vehicleBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  deleteText: { color: Colors.danger, fontSize: 12, fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  errorBox: { margin: 14, padding: 12, borderRadius: 10, backgroundColor: Colors.dangerBg },
  errorText: { color: Colors.danger, fontSize: 13 },
  emptyText: { textAlign: 'center', color: Colors.textMuted, marginTop: 40, fontSize: 14, paddingHorizontal: 24 },
});
