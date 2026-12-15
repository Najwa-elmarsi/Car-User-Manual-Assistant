package com.carmanual.assistant.service;

import com.carmanual.assistant.dto.*;
import com.carmanual.assistant.entity.RagasEvaluationRun;
import com.carmanual.assistant.entity.RagasEvaluationStatus;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.repository.RagasEvaluationRunRepository;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Decoupled RAGAS evaluation orchestration & persistence service.
 * Keeps evaluation runs completely separate from normal user chat sessions.
 */
@Service
public class RagasEvaluationService {

    private static final Logger log = LoggerFactory.getLogger(RagasEvaluationService.class);

    private final RagService ragService;
    private final RagasEvaluationRunRepository runRepository;
    private final ExecutorService evaluationExecutor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "ragas-evaluator-worker");
        t.setDaemon(true);
        return t;
    });

    @Value("${server.port:8080}")
    private int serverPort;

    @Value("${spring.ai.model.chat:ollama}")
    private String activeAiProvider;

    @Value("${spring.ai.ollama.chat.options.model:llama3.2:3b}")
    private String ollamaChatModel;

    @Value("${spring.ai.ollama.embedding.options.model:nomic-embed-text}")
    private String ollamaEmbeddingModel;

    @Value("${spring.ai.openai.chat.options.model:gpt-4o-mini}")
    private String openaiChatModel;

    @Value("${spring.ai.openai.embedding.options.model:text-embedding-3-small}")
    private String openaiEmbeddingModel;

    public RagasEvaluationService(RagService ragService,
                                  RagasEvaluationRunRepository runRepository) {
        this.ragService = ragService;
        this.runRepository = runRepository;
    }

    @PreDestroy
    public void shutdown() {
        evaluationExecutor.shutdownNow();
    }

    /**
     * Executes the real RAG pipeline on a single evaluation question without persisting chat messages.
     */
    public RagProbeResponse probeRag(RagProbeRequest request) {
        return ragService.evaluateQuestion(request.vehicleId(), request.question());
    }

    @Transactional(readOnly = true)
    public List<RagasEvaluationRunDto> listRuns() {
        return runRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public RagasEvaluationRunDto getRunById(Long id) {
        RagasEvaluationRun run = runRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RAGAS evaluation run not found: " + id));
        return toDto(run);
    }

    @Transactional(readOnly = true)
    public RagasEvaluationRunDto getLatestRun() {
        RagasEvaluationRun run = runRepository
                .findFirstByStatusOrderByCompletedAtDesc(RagasEvaluationStatus.COMPLETED)
                .or(() -> runRepository.findFirstByOrderByCreatedAtDesc())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No RAGAS evaluation runs found yet. Run the evaluator first."));
        return toDto(run);
    }

    @Transactional
    public RagasEvaluationRunDto importRun(RagasRunImportRequest request) {
        RagasEvaluationRun run;
        if (request.existingRunId() != null) {
            run = runRepository.findById(request.existingRunId())
                    .orElseGet(RagasEvaluationRun::new);
        } else {
            run = new RagasEvaluationRun();
        }

        run.setStatus(RagasEvaluationStatus.COMPLETED);
        run.setMode(request.mode() != null && !request.mode().isBlank() ? request.mode() : "BENCHMARK");
        run.setChatModel(request.chatModel() != null ? request.chatModel() : resolveDefaultChatModel());
        run.setEmbeddingModel(request.embeddingModel() != null ? request.embeddingModel() : resolveDefaultEmbeddingModel());
        run.setVehicleFilterId(request.vehicleFilterId());
        run.setTotalSamples(request.totalSamples() != null ? request.totalSamples() : 0);
        run.setEvaluatedSamples(request.evaluatedSamples() != null ? request.evaluatedSamples() : 0);
        run.setFaithfulness(request.faithfulness());
        run.setAnswerRelevancy(request.answerRelevancy());
        run.setContextPrecision(request.contextPrecision());
        run.setContextRecall(request.contextRecall());
        run.setOverallScore(request.overallScore());
        run.setResultsJson(request.resultsJson());
        run.setErrorMessage(null);
        run.setCompletedAt(Instant.now());

        return toDto(runRepository.save(run));
    }

    /**
     * Persists a new PENDING run and launches the independent Python RAGAS evaluator asynchronously.
     */
    public RagasEvaluationRunDto triggerEvaluationAsync(RagasRunTriggerRequest request) {
        RagasEvaluationRun run = new RagasEvaluationRun();
        run.setStatus(RagasEvaluationStatus.PENDING);
        run.setMode("BENCHMARK");
        run.setChatModel(resolveDefaultChatModel());
        run.setEmbeddingModel(resolveDefaultEmbeddingModel());
        if (request != null) {
            run.setVehicleFilterId(request.vehicleFilterId());
        }
        RagasEvaluationRun saved = runRepository.save(run);
        Long runId = saved.getId();

        evaluationExecutor.submit(() -> executePythonEvaluator(runId, request));
        return toDto(saved);
    }

    private void executePythonEvaluator(Long runId, RagasRunTriggerRequest request) {
        updateRunStatus(runId, RagasEvaluationStatus.RUNNING, null);
        try {
            Path evalDir = resolveEvaluationDirectory();
            Path scriptPath = evalDir.resolve("ragas_evaluator.py");
            if (!Files.exists(scriptPath)) {
                throw new IllegalStateException("RAGAS evaluator script not found at " + scriptPath.toAbsolutePath());
            }

            String pythonExecutable = resolvePythonExecutable(evalDir);
            List<String> command = new ArrayList<>();
            command.add(pythonExecutable);
            command.add(scriptPath.toAbsolutePath().toString());
            command.add("--backend-url");
            command.add("http://localhost:" + serverPort + "/api");
            command.add("--run-id");
            command.add(runId.toString());
            command.add("--publish-to-backend");

            if (request != null) {
                if (request.vehicleFilterId() != null) {
                    command.add("--vehicle-id");
                    command.add(request.vehicleFilterId().toString());
                }
                if (request.maxSamples() != null && request.maxSamples() > 0) {
                    command.add("--max-samples");
                    command.add(request.maxSamples().toString());
                }
                if (request.judgeProvider() != null && !request.judgeProvider().isBlank()) {
                    command.add("--judge-provider");
                    command.add(request.judgeProvider().trim());
                }
                if (request.judgeModel() != null && !request.judgeModel().isBlank()) {
                    command.add("--judge-model");
                    command.add(request.judgeModel().trim());
                }
            }

            log.info("[RAGAS-RUN-{}] Launching Python RAGAS evaluator: {}", runId, String.join(" ", command));
            ProcessBuilder pb = new ProcessBuilder(command);
            pb.directory(evalDir.toFile());
            pb.redirectErrorStream(true);
            Process process = pb.start();

            StringBuilder outputTail = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    log.info("[RAGAS-RUN-{}] {}", runId, line);
                    outputTail.append(line).append('\n');
                    if (outputTail.length() > 800) {
                        outputTail.delete(0, outputTail.length() - 800);
                    }
                }
            }

            int exitCode = process.waitFor();
            if (exitCode != 0) {
                String errMsg = "Python RAGAS evaluator exited with code " + exitCode + ". "
                        + outputTail.toString().trim();
                updateRunStatus(runId, RagasEvaluationStatus.FAILED, truncate(errMsg, 950));
            } else {
                // Ensure completed state if script finished cleanly
                runRepository.findById(runId).ifPresent(r -> {
                    if (r.getStatus() == RagasEvaluationStatus.RUNNING) {
                        r.setStatus(RagasEvaluationStatus.COMPLETED);
                        r.setCompletedAt(Instant.now());
                        runRepository.save(r);
                    }
                });
            }
        } catch (Exception ex) {
            log.error("[RAGAS-RUN-{}] Evaluation execution failed", runId, ex);
            updateRunStatus(runId, RagasEvaluationStatus.FAILED, truncate(ex.getMessage(), 950));
        }
    }

    private void updateRunStatus(Long runId, RagasEvaluationStatus status, String errorMessage) {
        runRepository.findById(runId).ifPresent(r -> {
            r.setStatus(status);
            if (errorMessage != null) {
                r.setErrorMessage(errorMessage);
            }
            if (status == RagasEvaluationStatus.COMPLETED || status == RagasEvaluationStatus.FAILED) {
                r.setCompletedAt(Instant.now());
            }
            runRepository.save(r);
        });
    }

    private Path resolveEvaluationDirectory() {
        Path direct = Path.of("evaluation");
        if (Files.isDirectory(direct)) {
            return direct.toAbsolutePath().normalize();
        }
        Path parent = Path.of("..", "evaluation");
        if (Files.isDirectory(parent)) {
            return parent.toAbsolutePath().normalize();
        }
        return direct.toAbsolutePath().normalize();
    }

    private String resolvePythonExecutable(Path evalDir) {
        Path winVenv = evalDir.resolve(".venv").resolve("Scripts").resolve("python.exe");
        if (Files.exists(winVenv)) {
            return winVenv.toAbsolutePath().toString();
        }
        Path unixVenv = evalDir.resolve(".venv").resolve("bin").resolve("python");
        if (Files.exists(unixVenv)) {
            return unixVenv.toAbsolutePath().toString();
        }
        return "python";
    }

    private String resolveDefaultChatModel() {
        return "openai".equalsIgnoreCase(activeAiProvider) ? openaiChatModel : ollamaChatModel;
    }

    private String resolveDefaultEmbeddingModel() {
        return "openai".equalsIgnoreCase(activeAiProvider) ? openaiEmbeddingModel : ollamaEmbeddingModel;
    }

    private String truncate(String s, int maxLen) {
        if (s == null) return null;
        return s.length() <= maxLen ? s : s.substring(0, maxLen - 3) + "...";
    }

    private RagasEvaluationRunDto toDto(RagasEvaluationRun r) {
        return new RagasEvaluationRunDto(
                r.getId(),
                r.getStatus(),
                r.getMode(),
                r.getChatModel(),
                r.getEmbeddingModel(),
                r.getVehicleFilterId(),
                r.getTotalSamples(),
                r.getEvaluatedSamples(),
                r.getFaithfulness(),
                r.getAnswerRelevancy(),
                r.getContextPrecision(),
                r.getContextRecall(),
                r.getOverallScore(),
                r.getResultsJson(),
                r.getErrorMessage(),
                r.getCreatedAt(),
                r.getCompletedAt()
        );
    }
}
