package com.carmanual.assistant.dto;

public record RagasRunImportRequest(
        Long existingRunId,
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
        String resultsJson
) {}
