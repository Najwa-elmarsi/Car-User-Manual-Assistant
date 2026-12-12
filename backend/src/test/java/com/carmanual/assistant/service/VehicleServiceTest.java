package com.carmanual.assistant.service;

import com.carmanual.assistant.dto.CreateVehicleRequest;
import com.carmanual.assistant.dto.VehicleDto;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.repository.ManualRepository;
import com.carmanual.assistant.repository.VehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VehicleServiceTest {

    @Mock
    private VehicleRepository vehicleRepository;

    @Mock
    private ManualRepository manualRepository;

    private VehicleService vehicleService;

    @BeforeEach
    void setUp() {
        vehicleService = new VehicleService(vehicleRepository, manualRepository);
    }

    @Test
    void shouldCreateNewVehicle() {
        when(vehicleRepository.findByBrandIgnoreCaseAndModelIgnoreCaseAndYear("Nissan", "Rogue", 2023))
                .thenReturn(Optional.empty());
        Vehicle saved = new Vehicle("Nissan", "Rogue", 2023, "Gasoline", "SUV");
        saved.setId(3L);
        when(vehicleRepository.save(any(Vehicle.class))).thenReturn(saved);
        when(manualRepository.findByVehicleIdOrderByLanguageAscTitleAsc(3L)).thenReturn(List.of());

        VehicleDto dto = vehicleService.createVehicle(new CreateVehicleRequest("Nissan", "Rogue", 2023, "Gasoline", "SUV"));

        assertThat(dto.id()).isEqualTo(3L);
        assertThat(dto.brand()).isEqualTo("Nissan");
        assertThat(dto.year()).isEqualTo(2023);
    }

    @Test
    void shouldRejectDuplicateVehicle() {
        Vehicle existing = new Vehicle("Ford", "Escape", 2022, "Hybrid", "SUV");
        when(vehicleRepository.findByBrandIgnoreCaseAndModelIgnoreCaseAndYear("Ford", "Escape", 2022))
                .thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> vehicleService.createVehicle(
                new CreateVehicleRequest("Ford", "Escape", 2022, "Hybrid", "SUV")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already exists");
    }

    @Test
    void shouldThrowNotFoundForUnknownId() {
        when(vehicleRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vehicleService.getVehicleById(404L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
