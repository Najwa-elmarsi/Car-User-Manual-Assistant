package com.carmanual.assistant.dto;

import com.carmanual.assistant.entity.MessageRole;
import java.time.Instant;
import java.util.List;

public record ChatMessageDto(
        Long id,
        MessageRole role,
        String content,
        boolean grounded,
        String safetyWarning,
        List<SourceReferenceDto> sources,
        Instant createdAt
) {}
