import React, { useCallback, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { conversationApi, extractApiErrorMessage, vehicleApi } from '../services/api';
import { useSelectedVehicle } from '../context/VehicleContext';
import { ConversationSummary } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/colors';
import { triggerLightImpact, triggerSelectionHaptic } from '../utils/haptics';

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

  const handleOpen = async (item: ConversationSummary) => {
    triggerSelectionHaptic();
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
      triggerLightImpact();
      setConversations((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleDelete = (item: ConversationSummary) => {
    Alert.alert(
      'Delete Conversation',
      `Remove "${item.title}" from your saved history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => performDelete(item.id),
        },
      ]
    );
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
          <Ionicons name="alert-circle" size={16} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHistory();
            }}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.kicker}>SAVED SESSIONS</Text>
            <Text style={styles.countSub}>
              {conversations.length} conversation(s) stored on server
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubbles-outline" size={32} color={Colors.textSubtle} />
            </View>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyText}>
              Select a vehicle and ask your first question to start a verified Q&amp;A session.
            </Text>
            <TouchableOpacity
              style={styles.startChatBtn}
              onPress={() => navigation.navigate('ChatHome', { conversationId: null })}
            >
              <Text style={styles.startChatText}>Start New Chat</Text>
            </TouchableOpacity>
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
                <Text style={styles.vehicleBadgeText} numberOfLines={1}>
                  {item.vehicleDisplayName}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
                hitSlop={10}
                accessibilityLabel="Delete conversation"
              >
                <Ionicons name="trash-outline" size={17} color={Colors.danger} />
              </TouchableOpacity>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.meta}>
                {item.messageCount} message(s) ·{' '}
                {new Date(item.updatedAt).toLocaleDateString()}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={Colors.textSubtle} />
            </View>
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
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  header: { marginBottom: 2 },
  kicker: { fontSize: 10, fontWeight: '700', color: Colors.accent, letterSpacing: 1 },
  countSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  vehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    flexShrink: 1,
  },
  vehicleBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.accent },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, lineHeight: 21 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  meta: { fontSize: 12, color: Colors.textMuted },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: Spacing.md,
    marginBottom: 0,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: { color: Colors.danger, fontSize: 13, flex: 1 },
  emptyBox: { alignItems: 'center', paddingVertical: 52, gap: 10 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptyText: {
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: 13,
    paddingHorizontal: 24,
    lineHeight: 19,
  },
  startChatBtn: {
    marginTop: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  startChatText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
