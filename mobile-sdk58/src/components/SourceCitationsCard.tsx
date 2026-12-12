import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SourceReference } from '../types';
import { Colors } from '../theme/colors';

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
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
      >
        <Text style={styles.headerText}>
          Verified Manual Sources ({sources.length})
        </Text>
        <Text style={styles.toggleText}>{expanded ? 'Hide' : 'Show'}</Text>
      </TouchableOpacity>

      <View style={styles.badgeRow}>
        {sources.map((src, index) => (
          <View key={`${src.documentId}-${src.pageNumber}-${index}`} style={styles.pageBadge}>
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
              <Text style={styles.manualTitle}>
                {src.manualTitle} — Page {src.pageNumber ?? '?'}
              </Text>
              <Text style={styles.sectionText}>
                Section: {src.section}
                {src.similarityScore !== null
                  ? ` • Match ${(src.similarityScore * 100).toFixed(0)}%`
                  : ''}
              </Text>
              {src.excerpt ? <Text style={styles.excerpt}>"{src.excerpt}"</Text> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryLight,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  pageBadge: {
    backgroundColor: '#DBEAFE',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pageBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  detailsList: {
    marginTop: 8,
    gap: 8,
  },
  sourceItem: {
    backgroundColor: Colors.surface,
    borderRadius: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  manualTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  excerpt: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});
