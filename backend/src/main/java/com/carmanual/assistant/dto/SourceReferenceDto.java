package com.carmanual.assistant.dto;

public record SourceReferenceDto(
        Long documentId,
        String manualTitle,
        String fileName,
        Integer pageNumber,
        String section,
        String language,
        Double similarityScore,
        String excerpt
) {}
