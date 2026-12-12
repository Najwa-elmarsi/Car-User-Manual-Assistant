import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { conversationApi, extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { ConversationSummary } from '../types';
import { Colors, Layout, Shadows } from '../theme/colors';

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
      navigation.navigate('ChatHome', { conversationId: item.id });
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const performDelete = async (id: number) => {
    try {
      await conversationApi.delete(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleDelete = (id: number) => {
    if (Platform.OS === 'web') {
      performDelete(id);
      return;
    }
    Alert.alert('Delete Conversation', 'Remove this conversation from history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => performDelete(id),
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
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
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.kicker}>CONVERSATION HISTORY</Text>
            <Text style={styles.heading}>Saved Sessions</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="chatbubbles-outline" size={38} color={Colors.textSubtle} />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyText}>
              Select a vehicle and ask your first question to start a verified session.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, Shadows.card]}
            onPress={() => handleOpen(item)}
            activeOpacity={0.82}
          >
            <View style={styles.row}>
              <View style={styles.vehicleBadge}>
                <Ionicons name="car-sport-outline" size={12} color={Colors.accent} />
                <Text style={styles.vehicleBadgeText}>{item.vehicleDisplayName}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={16} color={Colors.danger} />
              </TouchableOpacity>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.meta}>
              {item.messageCount} message(s)  •  Updated{' '}
              {new Date(item.updatedAt).toLocaleDateString()}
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
  list: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 12,
    maxWidth: Layout.maxChatWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { marginBottom: 4 },
  kicker: { fontSize: 11, fontWeight: '700', color: Colors.accent, letterSpacing: 1 },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  vehicleBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.accent },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, lineHeight: 21 },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  errorBox: {
    margin: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: { color: Colors.danger, fontSize: 13 },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptyText: { textAlign: 'center', color: Colors.textMuted, fontSize: 13, maxWidth: 320 },
});
