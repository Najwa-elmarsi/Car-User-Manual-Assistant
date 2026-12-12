package com.carmanual.assistant.dto;

import java.time.Instant;
import java.util.List;

public record ChatResponse(
        Long conversationId,
        Long messageId,
        Long vehicleId,
        String vehicleDisplayName,
        String question,
        String answer,
        boolean grounded,
        String safetyWarning,
        List<SourceReferenceDto> sources,
        long latencyMs,
        Instant timestamp
) {}
