package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.*;
import com.carmanual.assistant.service.RagasEvaluationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Decoupled RAGAS Evaluation REST API.
 * Operates independently from the normal user chat endpoints (/api/chat/ask).
 */
@RestController
@RequestMapping("/api/evaluation")
@Tag(name = "RAG Evaluation (RAGAS)", description = "Decoupled RAGAS evaluation probes, run history, and quality metrics")
public class RagasEvaluationController {

    private final RagasEvaluationService evaluationService;

    public RagasEvaluationController(RagasEvaluationService evaluationService) {
        this.evaluationService = evaluationService;
    }

    @PostMapping("/rag-probe")
    @Operation(summary = "Run the production RAG pipeline in non-persistent evaluation mode (returns full retrieved contexts for RAGAS)")
    public ResponseEntity<RagProbeResponse> probeRag(@Valid @RequestBody RagProbeRequest request) {
        return ResponseEntity.ok(evaluationService.probeRag(request));
    }

    @PostMapping("/runs/trigger")
    @Operation(summary = "Trigger an asynchronous Python RAGAS evaluation run against the live RAG pipeline")
    public ResponseEntity<RagasEvaluationRunDto> triggerRun(
            @RequestBody(required = false) RagasRunTriggerRequest request) {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(evaluationService.triggerEvaluationAsync(request));
    }

    @PostMapping("/runs/import")
    @Operation(summary = "Persist a completed RAGAS evaluation report produced by the Python RAGAS evaluator")
    public ResponseEntity<RagasEvaluationRunDto> importRun(@RequestBody RagasRunImportRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(evaluationService.importRun(request));
    }

    @GetMapping("/runs")
    @Operation(summary = "List all historical RAGAS evaluation runs sorted by newest first")
    public ResponseEntity<List<RagasEvaluationRunDto>> listRuns() {
        return ResponseEntity.ok(evaluationService.listRuns());
    }

    @GetMapping("/runs/latest")
    @Operation(summary = "Get the latest completed RAGAS evaluation run with full metrics and per-sample diagnostics")
    public ResponseEntity<RagasEvaluationRunDto> getLatestRun() {
        return ResponseEntity.ok(evaluationService.getLatestRun());
    }

    @GetMapping("/runs/{id}")
    @Operation(summary = "Get a specific RAGAS evaluation run by ID")
    public ResponseEntity<RagasEvaluationRunDto> getRunById(@PathVariable Long id) {
        return ResponseEntity.ok(evaluationService.getRunById(id));
    }
}
