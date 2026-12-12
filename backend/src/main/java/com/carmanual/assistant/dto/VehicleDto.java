package com.carmanual.assistant.dto;

import java.util.List;

public record VehicleDto(
        Long id,
        String brand,
        String model,
        Integer year,
        String fuelType,
        String description,
        int totalManuals,
        int indexedManuals,
        List<String> availableLanguages
) {}
