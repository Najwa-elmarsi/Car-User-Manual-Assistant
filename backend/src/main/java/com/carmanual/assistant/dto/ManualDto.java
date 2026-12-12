package com.carmanual.assistant.dto;

import com.carmanual.assistant.entity.ManualStatus;
import java.time.Instant;

public record ManualDto(
        Long id,
        Long vehicleId,
        String title,
        String fileName,
        String documentType,
        String language,
        String officialSourceUrl,
        Integer pageCount,
        Integer chunkCount,
        Long fileSizeBytes,
        ManualStatus status,
        Instant indexedAt
) {}
