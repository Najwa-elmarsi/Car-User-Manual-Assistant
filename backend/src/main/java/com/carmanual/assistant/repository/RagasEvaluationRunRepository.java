package com.carmanual.assistant.repository;

import com.carmanual.assistant.entity.RagasEvaluationRun;
import com.carmanual.assistant.entity.RagasEvaluationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RagasEvaluationRunRepository extends JpaRepository<RagasEvaluationRun, Long> {
    List<RagasEvaluationRun> findAllByOrderByCreatedAtDesc();
    Optional<RagasEvaluationRun> findFirstByOrderByCreatedAtDesc();
    Optional<RagasEvaluationRun> findFirstByStatusOrderByCompletedAtDesc(RagasEvaluationStatus status);
}
