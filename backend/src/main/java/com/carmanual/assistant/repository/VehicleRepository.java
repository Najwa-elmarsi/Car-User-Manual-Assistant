package com.carmanual.assistant.repository;

import com.carmanual.assistant.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    Optional<Vehicle> findByBrandIgnoreCaseAndModelIgnoreCaseAndYear(String brand, String model, Integer year);
    List<Vehicle> findAllByOrderByBrandAscModelAscYearDesc();
}
