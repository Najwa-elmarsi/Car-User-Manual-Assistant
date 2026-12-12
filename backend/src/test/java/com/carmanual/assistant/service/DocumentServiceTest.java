package com.carmanual.assistant.service;

import com.carmanual.assistant.config.RagProperties;
import com.carmanual.assistant.dto.IngestionResultDto;
import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.ManualStatus;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.exception.DocumentProcessingException;
import com.carmanual.assistant.repository.ManualRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.document.Document;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DocumentServiceTest {

    @Mock
    private ManualRepository manualRepository;

    @Mock
    private VectorStoreService vectorStoreService;

    private DocumentService documentService;
    private RagProperties ragProperties;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        ragProperties = new RagProperties();
        ragProperties.setCorpusBasePath(tempDir.toString());
        ragProperties.setChunkSizeTokens(120);
        ragProperties.setChunkOverlapChars(80);
        ragProperties.setMinChunkSizeChars(50);
        documentService = new DocumentService(manualRepository, vectorStoreService, new PdfTextCleaner(), ragProperties);
    }

    @Test
    void shouldRejectPathTraversalInRelativePath() {
        assertThatThrownBy(() -> documentService.resolvePdfPath("../../etc/passwd"))
                .isInstanceOf(DocumentProcessingException.class)
                .hasMessageContaining("path traversal");
    }

    @Test
    void shouldRejectNonPdfFileSignature() throws Exception {
        Path fakePdf = tempDir.resolve("malicious.pdf");
        Files.writeString(fakePdf, "<html>Not a PDF</html>", StandardCharsets.UTF_8);

        assertThatThrownBy(() -> documentService.validatePdfFile(fakePdf))
                .isInstanceOf(DocumentProcessingException.class)
                .hasMessageContaining("Invalid file signature");
    }

    @Test
    void shouldDetectScannedPdfWithTooFewCharacters() {
        List<Document> scannedPages = List.of(
                new Document("  ", Map.of("page_number", 1)),
                new Document("12", Map.of("page_number", 2))
        );

        assertThatThrownBy(() -> documentService.verifyNotScannedPdf(scannedPages, "scan.pdf"))
                .isInstanceOf(DocumentProcessingException.class)
                .hasMessageContaining("SCANNED_PDF_NOT_SUPPORTED");
    }

    @Test
    void shouldChunkTextWithOverlapAndPreserveVehicleAndPageMetadata() {
        Vehicle vehicle = new Vehicle("Nissan", "Rogue", 2023, "Gasoline", "SUV");
        vehicle.setId(42L);

        Manual manual = new Manual();
        manual.setId(7L);
        manual.setVehicle(vehicle);
        manual.setTitle("2023 Nissan Rogue Owner's Manual");
        manual.setFileName("nissan_rogue_2023_owners_manual_en.pdf");
        manual.setDocumentType("OWNERS_MANUAL");
        manual.setLanguage("en");

        String longPageText = "Engine Oil Maintenance\n" +
                "Check the engine oil level regularly using the dipstick. ".repeat(25);
        List<Document> pages = List.of(new Document(longPageText, Map.of("page_number", 312)));

        List<Document> chunks = documentService.buildChunksWithMetadata(pages, manual, vehicle);

        assertThat(chunks).hasSizeGreaterThan(1);
        for (Document chunk : chunks) {
            assertThat(chunk.getMetadata())
                    .containsEntry("vehicleId", "42")
                    .containsEntry("brand", "Nissan")
                    .containsEntry("model", "Rogue")
                    .containsEntry("year", "2023")
                    .containsEntry("documentId", "7")
                    .containsEntry("pageNumber", 312)
                    .containsEntry("language", "en");
        }
    }

    @Test
    void shouldSkipAlreadyIndexedManualWhenSha256Unchanged() throws Exception {
        Path pdfFile = tempDir.resolve("sample.pdf");
        Files.writeString(pdfFile, "%PDF-1.6\nSample valid header content", StandardCharsets.UTF_8);
        String sha = documentService.computeSha256(pdfFile);

        Vehicle vehicle = new Vehicle("Ford", "Escape", 2022, "Hybrid", "SUV");
        vehicle.setId(1L);

        Manual manual = new Manual();
        manual.setId(10L);
        manual.setVehicle(vehicle);
        manual.setFileName("sample.pdf");
        manual.setRelativeFilePath("sample.pdf");
        manual.setStatus(ManualStatus.INDEXED);
        manual.setSha256Hash(sha);
        manual.setPageCount(100);
        manual.setChunkCount(250);

        when(manualRepository.findById(10L)).thenReturn(Optional.of(manual));

        IngestionResultDto result = documentService.ingestManual(10L, false);

        assertThat(result.skippedAlreadyIndexed()).isTrue();
        assertThat(result.status()).isEqualTo(ManualStatus.INDEXED);
        verifyNoInteractions(vectorStoreService);
    }
}
