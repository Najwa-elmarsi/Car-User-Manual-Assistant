import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SourceReference } from '../types';
import { Colors } from '../theme/colors';
import { triggerSelectionHaptic } from '../utils/haptics';

interface Props {
  sources: SourceReference[];
}

export const SourceCitationsCard: React.FC<Props> = ({ sources }) => {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <View style={styles.container} testID="source-citations-card">
      <TouchableOpacity
        style={styles.header}
        onPress={() => {
          triggerSelectionHaptic();
          setExpanded((prev) => !prev);
        }}
        accessibilityRole="button"
        activeOpacity={0.7}
        hitSlop={6}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="document-text-outline" size={15} color={Colors.primary} />
          <Text style={styles.headerText} numberOfLines={1}>
            Manual Sources ({sources.length})
          </Text>
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleText}>{expanded ? 'Hide' : 'Excerpts'}</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={Colors.textSecondary}
          />
        </View>
      </TouchableOpacity>

      <View style={styles.badgeRow}>
        {sources.map((src, index) => (
          <View key={`${src.documentId}-${src.pageNumber}-${index}`} style={styles.pageBadge}>
            <Ionicons name="bookmark-outline" size={11} color={Colors.accent} />
            <Text style={styles.pageBadgeText}>
              p. {src.pageNumber ?? '?'} ({src.language.toUpperCase()})
            </Text>
          </View>
        ))}
      </View>

      {expanded && (
        <View style={styles.detailsList}>
          {sources.map((src, index) => (
            <View key={`detail-${index}`} style={styles.sourceItem}>
              <View style={styles.sourceTopRow}>
                <Text style={styles.manualTitle} numberOfLines={2}>
                  {src.manualTitle}
                </Text>
                <View style={styles.pageTag}>
                  <Text style={styles.pageTagText}>Page {src.pageNumber ?? '?'}</Text>
                </View>
              </View>
              <Text style={styles.sectionText}>
                Section: {src.section}
                {src.similarityScore !== null
                  ? `  •  Relevance ${(src.similarityScore * 100).toFixed(0)}%`
                  : ''}
              </Text>
              {src.excerpt ? (
                <Text style={styles.excerpt}>"{src.excerpt}"</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  pageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pageBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  detailsList: {
    marginTop: 10,
    gap: 8,
  },
  sourceItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sourceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  manualTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  pageTag: {
    backgroundColor: Colors.accentSoft,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pageTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
  },
  sectionText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  excerpt: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 6,
    lineHeight: 17,
  },
});
