package com.carmanual.assistant.dto;

import java.time.Instant;

public record ConversationSummaryDto(
        Long id,
        Long vehicleId,
        String vehicleDisplayName,
        String title,
        long messageCount,
        Instant createdAt,
        Instant updatedAt
) {}
