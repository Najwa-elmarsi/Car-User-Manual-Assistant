package com.carmanual.assistant.integration;

import com.carmanual.assistant.config.RagProperties;
import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.repository.ManualRepository;
import com.carmanual.assistant.service.DocumentService;
import com.carmanual.assistant.service.PdfTextCleaner;
import com.carmanual.assistant.service.VectorStoreService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.ai.document.Document;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Integration test verifying REAL PDF extraction, scanned-PDF detection, cleaning,
 * and metadata-preserving chunking against the official car manuals downloaded in ../data/manuals/.
 */
class RealPdfExtractionIntegrationTest {

    private DocumentService documentService;
    private Path corpusRoot;

    @BeforeEach
    void setUp() {
        corpusRoot = Path.of("..", "data", "manuals").toAbsolutePath().normalize();
        RagProperties props = new RagProperties();
        props.setCorpusBasePath(corpusRoot.toString());
        documentService = new DocumentService(
                Mockito.mock(ManualRepository.class),
                Mockito.mock(VectorStoreService.class),
                new PdfTextCleaner(),
                props
        );
    }

    @Test
    void shouldValidateAndExtractAllCuratedOfficialManuals() {
        List<String> expectedRelativePaths = List.of(
                "ford/ford_escape_2022_owners_manual_en.pdf",
                "ford/ford_escape_2022_owners_manual_fr.pdf",
                "nissan/nissan_rogue_2022_owners_manual_en.pdf",
                "nissan/nissan_rogue_2023_owners_manual_en.pdf",
                "nissan/nissan_altima_2023_owners_manual_en.pdf",
                "mazda/mazda_mx5_2022_owners_manual_en.pdf",
                "hyundai/hyundai_2022_owners_handbook_warranty_en.pdf"
        );

        System.out.println("=== REAL OFFICIAL CORPUS EXTRACTION REPORT ===");
        for (String relPath : expectedRelativePaths) {
            Path pdf = documentService.resolvePdfPath(relPath);
            assertThat(Files.exists(pdf)).as("Official PDF exists: " + relPath).isTrue();

            documentService.validatePdfFile(pdf);
            List<Document> pages = documentService.extractPages(pdf);
            assertThat(pages).isNotEmpty();

            documentService.verifyNotScannedPdf(pages, pdf.getFileName().toString());

            long totalChars = pages.stream().mapToLong(d -> d.getText() != null ? d.getText().trim().length() : 0).sum();
            double avgChars = (double) totalChars / pages.size();

            Vehicle sampleVehicle = new Vehicle("TestBrand", "TestModel", 2022, "Gasoline", "Test");
            sampleVehicle.setId(1L);
            Manual sampleManual = new Manual();
            sampleManual.setId(1L);
            sampleManual.setVehicle(sampleVehicle);
            sampleManual.setTitle(pdf.getFileName().toString());
            sampleManual.setFileName(pdf.getFileName().toString());
            sampleManual.setDocumentType("OWNERS_MANUAL");
            sampleManual.setLanguage(relPath.endsWith("_fr.pdf") ? "fr" : "en");

            List<Document> chunks = documentService.buildChunksWithMetadata(pages, sampleManual, sampleVehicle);
            assertThat(chunks).isNotEmpty();

            System.out.printf("VERIFIED | %-48s | pages=%4d | chunks=%4d | avgChars/page=%.0f%n",
                    pdf.getFileName(), pages.size(), chunks.size(), avgChars);
        }
    }
}
