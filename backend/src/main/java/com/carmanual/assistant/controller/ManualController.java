package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.IngestionResultDto;
import com.carmanual.assistant.dto.ManualDto;
import com.carmanual.assistant.service.DocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Exposes read endpoints for curated official manuals and internal/admin ingestion endpoints.
 * End users do NOT upload manuals; all PDFs are curated and stored in data/manuals/.
 */
@RestController
@RequestMapping("/api/manuals")
@Tag(name = "Manuals", description = "Curated official manuals metadata and backend ingestion pipeline")
public class ManualController {

    private final DocumentService documentService;

    public ManualController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    @Operation(summary = "List all curated official manuals")
    public ResponseEntity<List<ManualDto>> getAllManuals() {
        return ResponseEntity.ok(documentService.getAllManuals());
    }

    @GetMapping("/vehicle/{vehicleId}")
    @Operation(summary = "List all curated official manuals associated with a vehicle")
    public ResponseEntity<List<ManualDto>> getManualsByVehicle(@PathVariable Long vehicleId) {
        return ResponseEntity.ok(documentService.getManualsByVehicle(vehicleId));
    }

    @PostMapping("/ingest")
    @Operation(summary = "Ingest all curated manuals from data/manuals/ into ChromaDB (Admin)")
    public ResponseEntity<List<IngestionResultDto>> ingestAll(
            @RequestParam(defaultValue = "false") boolean forceReindex) {
        return ResponseEntity.ok(documentService.ingestAllPendingManuals(forceReindex));
    }

    @PostMapping("/{manualId}/ingest")
    @Operation(summary = "Ingest or re-index a single curated manual into ChromaDB (Admin)")
    public ResponseEntity<IngestionResultDto> ingestOne(
            @PathVariable Long manualId,
            @RequestParam(defaultValue = "false") boolean forceReindex) {
        return ResponseEntity.ok(documentService.ingestManual(manualId, forceReindex));
    }

    @DeleteMapping("/{manualId}/index")
    @Operation(summary = "Remove a manual's vectors from ChromaDB and reset status to PENDING (Admin)")
    public ResponseEntity<Void> deleteManualIndex(@PathVariable Long manualId) {
        documentService.deleteManualIndex(manualId);
        return ResponseEntity.noContent().build();
    }
}
