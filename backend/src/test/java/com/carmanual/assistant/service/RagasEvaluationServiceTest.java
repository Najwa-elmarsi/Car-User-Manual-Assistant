package com.carmanual.assistant.service;

import com.carmanual.assistant.dto.*;
import com.carmanual.assistant.entity.RagasEvaluationRun;
import com.carmanual.assistant.entity.RagasEvaluationStatus;
import com.carmanual.assistant.repository.RagasEvaluationRunRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RagasEvaluationServiceTest {

    @Mock
    private RagService ragService;

    @Mock
    private RagasEvaluationRunRepository runRepository;

    private RagasEvaluationService evaluationService;

    @BeforeEach
    void setUp() {
        evaluationService = new RagasEvaluationService(ragService, runRepository);
    }

    @Test
    void probeRag_delegatesToNonPersistentEvaluateQuestion() {
        RagProbeResponse expected = new RagProbeResponse(
                6L,
                "Hyundai 2022 Lineup (Warranty & Maintenance) (2022)",
                "What is the Powertrain Limited Warranty?",
                "10 years / 100,000 miles for original owners.",
                true,
                null,
                List.of("Full chunk text from page 27..."),
                List.of(),
                310L,
                Instant.now()
        );
        when(ragService.evaluateQuestion(6L, "What is the Powertrain Limited Warranty?"))
                .thenReturn(expected);

        RagProbeResponse actual = evaluationService.probeRag(
                new RagProbeRequest(6L, "What is the Powertrain Limited Warranty?")
        );

        assertThat(actual.grounded()).isTrue();
        assertThat(actual.retrievedContexts()).containsExactly("Full chunk text from page 27...");
        verify(ragService).evaluateQuestion(6L, "What is the Powertrain Limited Warranty?");
        verify(ragService, never()).askQuestion(any());
    }

    @Test
    void importRun_persistsCompletedRagasMetrics() {
        RagasRunImportRequest req = new RagasRunImportRequest(
                null,
                "BENCHMARK",
                "ollama/llama3.2:3b",
                "ollama/nomic-embed-text",
                6L,
                10,
                5,
                0.91,
                0.86,
                0.84,
                0.88,
                0.875,
                "{\"summary\":\"ok\"}"
        );

        when(runRepository.save(any(RagasEvaluationRun.class))).thenAnswer(inv -> {
            RagasEvaluationRun r = inv.getArgument(0);
            r.setId(42L);
            return r;
        });

        RagasEvaluationRunDto saved = evaluationService.importRun(req);

        ArgumentCaptor<RagasEvaluationRun> captor = ArgumentCaptor.forClass(RagasEvaluationRun.class);
        verify(runRepository).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(RagasEvaluationStatus.COMPLETED);
        assertThat(saved.id()).isEqualTo(42L);
        assertThat(saved.faithfulness()).isEqualTo(0.91);
        assertThat(saved.overallScore()).isEqualTo(0.875);
    }

    @Test
    void getLatestRun_returnsMostRecentCompletedRun() {
        RagasEvaluationRun run = new RagasEvaluationRun();
        run.setId(7L);
        run.setStatus(RagasEvaluationStatus.COMPLETED);
        run.setFaithfulness(0.9);
        run.setAnswerRelevancy(0.85);
        run.setContextPrecision(0.8);
        run.setContextRecall(0.88);
        run.setOverallScore(0.86);

        when(runRepository.findFirstByStatusOrderByCompletedAtDesc(RagasEvaluationStatus.COMPLETED))
                .thenReturn(Optional.of(run));

        RagasEvaluationRunDto dto = evaluationService.getLatestRun();
        assertThat(dto.id()).isEqualTo(7L);
        assertThat(dto.contextRecall()).isEqualTo(0.88);
    }
}
