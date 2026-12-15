package com.carmanual.assistant.dto;

public record RagasRunTriggerRequest(
        Long vehicleFilterId,
        Integer maxSamples,
        String judgeProvider,
        String judgeModel
) {}
