package com.carmanual.assistant.service;

import com.carmanual.assistant.dto.CreateVehicleRequest;
import com.carmanual.assistant.dto.VehicleDto;
import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.ManualStatus;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.repository.ManualRepository;
import com.carmanual.assistant.repository.VehicleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final ManualRepository manualRepository;

    public VehicleService(VehicleRepository vehicleRepository, ManualRepository manualRepository) {
        this.vehicleRepository = vehicleRepository;
        this.manualRepository = manualRepository;
    }

    @Transactional(readOnly = true)
    public List<VehicleDto> getAllVehicles() {
        return vehicleRepository.findAllByOrderByBrandAscModelAscYearDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public VehicleDto getVehicleById(Long id) {
        Vehicle vehicle = findEntityById(id);
        return toDto(vehicle);
    }

    @Transactional(readOnly = true)
    public Vehicle findEntityById(Long id) {
        return vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with id: " + id));
    }

    @Transactional
    public VehicleDto createVehicle(CreateVehicleRequest request) {
        vehicleRepository.findByBrandIgnoreCaseAndModelIgnoreCaseAndYear(
                request.brand().trim(), request.model().trim(), request.year()
        ).ifPresent(existing -> {
            throw new IllegalArgumentException("Vehicle already exists: " + existing.getDisplayName());
        });

        Vehicle vehicle = new Vehicle(
                request.brand().trim(),
                request.model().trim(),
                request.year(),
                request.fuelType() != null ? request.fuelType().trim() : null,
                request.description() != null ? request.description().trim() : null
        );
        Vehicle saved = vehicleRepository.save(vehicle);
        return toDto(saved);
    }

    private VehicleDto toDto(Vehicle vehicle) {
        List<Manual> manuals = manualRepository.findByVehicleIdOrderByLanguageAscTitleAsc(vehicle.getId());
        int indexedCount = (int) manuals.stream()
                .filter(m -> m.getStatus() == ManualStatus.INDEXED)
                .count();
        List<String> languages = manuals.stream()
                .map(Manual::getLanguage)
                .distinct()
                .sorted()
                .toList();

        return new VehicleDto(
                vehicle.getId(),
                vehicle.getBrand(),
                vehicle.getModel(),
                vehicle.getYear(),
                vehicle.getFuelType(),
                vehicle.getDescription(),
                manuals.size(),
                indexedCount,
                languages
        );
    }
}
