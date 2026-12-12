package com.carmanual.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChatRequest(
        @NotNull(message = "vehicleId is required")
        Long vehicleId,

        Long conversationId,

        @NotBlank(message = "question is required")
        @Size(min = 3, max = 1000, message = "question must be between 3 and 1000 characters")
        String question
) {}
