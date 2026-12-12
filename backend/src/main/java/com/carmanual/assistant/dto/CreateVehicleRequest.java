package com.carmanual.assistant.dto;

import jakarta.validation.constraints.*;

public record CreateVehicleRequest(
        @NotBlank(message = "Brand is required")
        @Size(max = 80)
        String brand,

        @NotBlank(message = "Model is required")
        @Size(max = 100)
        String model,

        @NotNull(message = "Year is required")
        @Min(value = 1990, message = "Year must be >= 1990")
        @Max(value = 2030, message = "Year must be <= 2030")
        Integer year,

        @Size(max = 80)
        String fuelType,

        @Size(max = 500)
        String description
) {}
