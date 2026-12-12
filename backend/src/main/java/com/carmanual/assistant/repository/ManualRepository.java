package com.carmanual.assistant.repository;

import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.ManualStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ManualRepository extends JpaRepository<Manual, Long> {
    @Override
    @EntityGraph(attributePaths = "vehicle")
    Optional<Manual> findById(Long id);

    List<Manual> findByVehicleIdOrderByLanguageAscTitleAsc(Long vehicleId);
    Optional<Manual> findBySha256Hash(String sha256Hash);
    Optional<Manual> findByRelativeFilePath(String relativeFilePath);
    long countByVehicleIdAndStatus(Long vehicleId, ManualStatus status);
}
