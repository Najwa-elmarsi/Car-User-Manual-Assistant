import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChatMessage } from '../types';
import { Colors } from '../theme/colors';
import { SafetyAlertBanner } from './SafetyAlertBanner';
import { SourceCitationsCard } from './SourceCitationsCard';

interface ParsedAnswer {
  mainAnswer: string;
  details: string[];
  steps: string[];
  inlineSourceLines: string[];
}

function stripMarkdownBold(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').trim();
}

function parseStructuredContent(raw: string): ParsedAnswer {
  const cleaned = (raw || '').trim();
  if (!cleaned) {
    return { mainAnswer: '', details: [], steps: [], inlineSourceLines: [] };
  }

  // Check if response uses the structured **Answer:** / **Details:** / **Source:** format
  const hasStructuredHeaders = /\*\*Answer:\*\*|\*\*Details:\*\*|\*\*Source:\*\*/i.test(cleaned);
  if (!hasStructuredHeaders) {
    // Still detect numbered step-by-step instructions in multi-line replies
    const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const steps: string[] = [];
    const prose: string[] = [];
    for (const line of lines) {
      const stepMatch = line.match(/^\d+[.)]\s+(.*)$/);
      if (stepMatch) {
        steps.push(stripMarkdownBold(stepMatch[1]));
      } else {
        prose.push(stripMarkdownBold(line));
      }
    }
    if (steps.length >= 2) {
      return {
        mainAnswer: prose.join('\n'),
        details: [],
        steps,
        inlineSourceLines: [],
      };
    }
    return {
      mainAnswer: cleaned,
      details: [],
      steps: [],
      inlineSourceLines: [],
    };
  }

  let currentSection: 'answer' | 'details' | 'source' = 'answer';
  const answerLines: string[] = [];
  const detailLines: string[] = [];
  const stepLines: string[] = [];
  const sourceLines: string[] = [];

  for (const rawLine of cleaned.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^\*\*Answer:\*\*/i.test(line)) {
      currentSection = 'answer';
      const rest = line.replace(/^\*\*Answer:\*\*/i, '').trim();
      if (rest) answerLines.push(stripMarkdownBold(rest));
      continue;
    }
    if (/^\*\*Details:\*\*/i.test(line)) {
      currentSection = 'details';
      const rest = line.replace(/^\*\*Details:\*\*/i, '').trim();
      if (rest) detailLines.push(stripMarkdownBold(rest));
      continue;
    }
    if (/^\*\*Source:\*\*/i.test(line)) {
      currentSection = 'source';
      const rest = line.replace(/^\*\*Source:\*\*/i, '').trim();
      if (rest) sourceLines.push(stripMarkdownBold(rest));
      continue;
    }

    if (currentSection === 'answer') {
      answerLines.push(stripMarkdownBold(line));
    } else if (currentSection === 'details') {
      const stepMatch = line.match(/^\d+[.)]\s+(.*)$/);
      if (stepMatch) {
        stepLines.push(stripMarkdownBold(stepMatch[1]));
      } else {
        detailLines.push(stripMarkdownBold(line.replace(/^[-•*]\s+/, '')));
      }
    } else {
      sourceLines.push(stripMarkdownBold(line.replace(/^[-•*]\s+/, '')));
    }
  }

  return {
    mainAnswer: answerLines.join('\n') || cleaned,
    details: detailLines,
    steps: stepLines,
    inlineSourceLines: sourceLines,
  };
}

interface Props {
  message: ChatMessage;
}

export const StructuredAssistantMessage: React.FC<Props> = ({ message }) => {
  const parsed = parseStructuredContent(message.content);
  const hasSources = Boolean(message.sources && message.sources.length > 0);

  return (
    <View style={styles.container}>
      {/* Grounded / Not Found Header */}
      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusPill,
            message.grounded ? styles.groundedPill : styles.ungroundedPill,
          ]}
        >
          <Ionicons
            name={message.grounded ? 'shield-checkmark' : 'alert-circle'}
            size={13}
            color={message.grounded ? Colors.success : Colors.warning}
          />
          <Text
            style={[
              styles.statusText,
              message.grounded ? styles.groundedText : styles.ungroundedText,
            ]}
          >
            {message.grounded ? 'Verified in Official Manual' : 'Not Found in Available Manuals'}
          </Text>
        </View>
      </View>

      {/* Main Answer Block */}
      {!message.grounded ? (
        <View style={styles.notFoundCard} testID="ungrounded-notice-box">
          <Ionicons name="information-circle-outline" size={18} color={Colors.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.notFoundTitle}>No Supporting Manual Reference Found</Text>
            <Text style={styles.notFoundBody}>{parsed.mainAnswer}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.sectionBlock}>
          {parsed.mainAnswer ? (
            <Text style={styles.mainAnswerText}>{parsed.mainAnswer}</Text>
          ) : null}
        </View>
      )}

      {/* Important Information / Details */}
      {parsed.details.length > 0 && (
        <View style={styles.detailsBox}>
          <View style={styles.subHeader}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.primary} />
            <Text style={styles.subHeaderText}>Important Details</Text>
          </View>
          {parsed.details.map((item, idx) => (
            <View key={`d-${idx}`} style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.detailText}>{item}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Step-by-Step Instructions */}
      {parsed.steps.length > 0 && (
        <View style={styles.stepsBox}>
          <View style={styles.subHeader}>
            <Ionicons name="list-outline" size={14} color={Colors.accent} />
            <Text style={styles.subHeaderText}>Step-by-Step Procedure</Text>
          </View>
          {parsed.steps.map((step, idx) => (
            <View key={`s-${idx}`} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{idx + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Safety Alert Banner */}
      {message.safetyWarning ? <SafetyAlertBanner warning={message.safetyWarning} /> : null}

      {/* Official Source Citations */}
      {hasSources ? (
        <SourceCitationsCard sources={message.sources} />
      ) : parsed.inlineSourceLines.length > 0 ? (
        <View style={styles.inlineSourceBox}>
          <View style={styles.subHeader}>
            <Ionicons name="document-text-outline" size={13} color={Colors.textSecondary} />
            <Text style={styles.subHeaderText}>Document Reference</Text>
          </View>
          {parsed.inlineSourceLines.map((line, i) => (
            <Text key={`src-${i}`} style={styles.inlineSourceText}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  groundedPill: {
    backgroundColor: Colors.successBg,
    borderColor: Colors.successBorder,
  },
  ungroundedPill: {
    backgroundColor: Colors.warningBg,
    borderColor: Colors.warningBorder,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  groundedText: {
    color: Colors.success,
  },
  ungroundedText: {
    color: Colors.warning,
  },
  sectionBlock: {
    marginBottom: 2,
  },
  mainAnswerText: {
    fontSize: 15,
    color: Colors.textPrimary,
    lineHeight: 23,
  },
  notFoundCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.warningBg,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    borderRadius: 12,
    padding: 12,
  },
  notFoundTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.warning,
    marginBottom: 3,
  },
  notFoundBody: {
    fontSize: 13,
    color: '#78350F',
    lineHeight: 19,
  },
  detailsBox: {
    marginTop: 12,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  stepsBox: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  subHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primaryLight,
    marginTop: 7,
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  inlineSourceBox: {
    marginTop: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 3,
  },
  inlineSourceText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
