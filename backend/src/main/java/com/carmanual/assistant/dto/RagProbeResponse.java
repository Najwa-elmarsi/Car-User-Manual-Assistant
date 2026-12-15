package com.carmanual.assistant.dto;

import java.time.Instant;
import java.util.List;

/**
 * Non-persistent trace of a single RAG pipeline execution intended exclusively for
 * offline/decoupled evaluation (RAGAS). Exposes full retrieved passage texts rather
 * than UI-truncated excerpts so Faithfulness, Context Precision and Context Recall
 * are computed against the exact context passed to the LLM.
 */
public record RagProbeResponse(
        Long vehicleId,
        String vehicleDisplayName,
        String question,
        String answer,
        boolean grounded,
        String safetyWarning,
        List<String> retrievedContexts,
        List<SourceReferenceDto> sources,
        long latencyMs,
        Instant timestamp
) {}
