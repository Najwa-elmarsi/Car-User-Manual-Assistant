package com.carmanual.assistant.dto;

import com.carmanual.assistant.entity.ManualStatus;

public record IngestionResultDto(
        Long manualId,
        String fileName,
        String vehicleDisplayName,
        ManualStatus status,
        int pageCount,
        int chunkCount,
        boolean skippedAlreadyIndexed,
        String message
) {}
