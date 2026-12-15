package com.carmanual.assistant.dto;

import com.carmanual.assistant.entity.RagasEvaluationStatus;
import java.time.Instant;

public record RagasEvaluationRunDto(
        Long id,
        RagasEvaluationStatus status,
        String mode,
        String chatModel,
        String embeddingModel,
        Long vehicleFilterId,
        Integer totalSamples,
        Integer evaluatedSamples,
        Double faithfulness,
        Double answerRelevancy,
        Double contextPrecision,
        Double contextRecall,
        Double overallScore,
        String resultsJson,
        String errorMessage,
        Instant createdAt,
        Instant completedAt
) {}
