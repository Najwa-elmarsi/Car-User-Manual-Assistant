package com.carmanual.assistant.service;

import com.carmanual.assistant.config.RagProperties;
import com.carmanual.assistant.dto.IngestionResultDto;
import com.carmanual.assistant.dto.ManualDto;
import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.ManualStatus;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.exception.DocumentProcessingException;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.repository.ManualRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.reader.pdf.config.PdfDocumentReaderConfig;
import org.springframework.core.io.FileSystemResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.*;

/**
 * Curated Document Ingestion Pipeline:
 * 1. Validates local official PDF (exists, size, %PDF- magic bytes)
 * 2. Computes SHA-256 hash to prevent duplicate indexing
 * 3. Extracts page-by-page text via Spring AI PagePdfDocumentReader (Apache PDFBox)
 * 4. Detects scanned PDFs (low average extractable text per page)
 * 5. Cleans text while preserving numbers, units, and warning labels
 * 6. Splits into overlapping chunks with full vehicle & page metadata
 * 7. Stores vectors in ChromaDB via VectorStoreService
 */
@Service
public class DocumentService {

    private static final Logger log = LoggerFactory.getLogger(DocumentService.class);

    private final ManualRepository manualRepository;
    private final VectorStoreService vectorStoreService;
    private final PdfTextCleaner textCleaner;
    private final RagProperties ragProperties;

    public DocumentService(ManualRepository manualRepository,
                           VectorStoreService vectorStoreService,
                           PdfTextCleaner textCleaner,
                           RagProperties ragProperties) {
        this.manualRepository = manualRepository;
        this.vectorStoreService = vectorStoreService;
        this.textCleaner = textCleaner;
        this.ragProperties = ragProperties;
    }

    @Transactional(readOnly = true)
    public List<ManualDto> getManualsByVehicle(Long vehicleId) {
        return manualRepository.findByVehicleIdOrderByLanguageAscTitleAsc(vehicleId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ManualDto> getAllManuals() {
        return manualRepository.findAll().stream()
                .map(this::toDto)
                .toList();
    }

    public List<IngestionResultDto> ingestAllPendingManuals(boolean forceReindex) {
        List<Manual> manuals = manualRepository.findAll();
        List<IngestionResultDto> results = new ArrayList<>();
        for (Manual manual : manuals) {
            results.add(ingestManual(manual.getId(), forceReindex));
        }
        return results;
    }

    public IngestionResultDto ingestManual(Long manualId, boolean forceReindex) {
        Manual manual = manualRepository.findById(manualId)
                .orElseThrow(() -> new ResourceNotFoundException("Manual not found with id: " + manualId));
        Vehicle vehicle = manual.getVehicle();
        Path pdfPath = resolvePdfPath(manual.getRelativeFilePath());

        validatePdfFile(pdfPath);
        String sha256 = computeSha256(pdfPath);
        long fileSize = getFileSize(pdfPath);

        if (!forceReindex
                && manual.getStatus() == ManualStatus.INDEXED
                && sha256.equalsIgnoreCase(manual.getSha256Hash())) {
            log.info("Skipping already-indexed manual: {} (SHA-256 unchanged)", manual.getFileName());
            return new IngestionResultDto(
                    manual.getId(),
                    manual.getFileName(),
                    vehicle.getDisplayName(),
                    ManualStatus.INDEXED,
                    manual.getPageCount() != null ? manual.getPageCount() : 0,
                    manual.getChunkCount() != null ? manual.getChunkCount() : 0,
                    true,
                    "Manual already indexed with identical SHA-256 checksum."
            );
        }

        // Check if another manual entity already indexed the exact same PDF binary
        manualRepository.findBySha256Hash(sha256)
                .filter(existing -> !existing.getId().equals(manual.getId()))
                .ifPresent(existing -> {
                    throw new DocumentProcessingException(
                            "Duplicate PDF detected: identical SHA-256 already registered under manual id=" + existing.getId());
                });

        manual.setStatus(ManualStatus.INDEXING);
        manual.setErrorMessage(null);
        manualRepository.save(manual);

        try {
            if (forceReindex) {
                vectorStoreService.deleteByDocumentId(manual.getId());
            }

            List<Document> pageDocuments = extractPages(pdfPath);
            int pageCount = pageDocuments.size();
            verifyNotScannedPdf(pageDocuments, manual.getFileName());

            List<Document> chunks = buildChunksWithMetadata(pageDocuments, manual, vehicle);
            vectorStoreService.addDocuments(chunks);

            manual.setSha256Hash(sha256);
            manual.setFileSizeBytes(fileSize);
            manual.setPageCount(pageCount);
            manual.setChunkCount(chunks.size());
            manual.setStatus(ManualStatus.INDEXED);
            manual.setIndexedAt(Instant.now());
            manual.setErrorMessage(null);
            manualRepository.save(manual);

            log.info("Successfully indexed {} -> {} pages, {} chunks in ChromaDB",
                    manual.getFileName(), pageCount, chunks.size());

            return new IngestionResultDto(
                    manual.getId(),
                    manual.getFileName(),
                    vehicle.getDisplayName(),
                    ManualStatus.INDEXED,
                    pageCount,
                    chunks.size(),
                    false,
                    "Indexed successfully into ChromaDB."
            );
        } catch (Exception ex) {
            manual.setStatus(ManualStatus.FAILED);
            manual.setErrorMessage(truncate(ex.getMessage(), 950));
            manualRepository.save(manual);
            if (ex instanceof DocumentProcessingException dpe) {
                throw dpe;
            }
            throw new DocumentProcessingException("Failed to ingest manual " + manual.getFileName() + ": " + ex.getMessage(), ex);
        }
    }

    @Transactional
    public void deleteManualIndex(Long manualId) {
        Manual manual = manualRepository.findById(manualId)
                .orElseThrow(() -> new ResourceNotFoundException("Manual not found with id: " + manualId));
        vectorStoreService.deleteByDocumentId(manual.getId());
        manual.setStatus(ManualStatus.PENDING);
        manual.setChunkCount(0);
        manual.setIndexedAt(null);
        manualRepository.save(manual);
    }

    public Path resolvePdfPath(String relativeFilePath) {
        Path base = Path.of(ragProperties.getCorpusBasePath()).toAbsolutePath().normalize();
        Path resolved = base.resolve(relativeFilePath).normalize();
        if (!resolved.startsWith(base)) {
            throw new DocumentProcessingException("Invalid relative manual path (path traversal blocked): " + relativeFilePath);
        }
        return resolved;
    }

    public void validatePdfFile(Path pdfPath) {
        if (!Files.exists(pdfPath) || !Files.isRegularFile(pdfPath)) {
            throw new DocumentProcessingException("Manual PDF file not found on disk: " + pdfPath);
        }
        long size = getFileSize(pdfPath);
        if (size <= 5) {
            throw new DocumentProcessingException("Manual PDF file is empty or truncated: " + pdfPath.getFileName());
        }
        if (size > ragProperties.getMaxPdfSizeBytes()) {
            throw new DocumentProcessingException("Manual PDF exceeds maximum allowed size (" + ragProperties.getMaxPdfSizeBytes() + " bytes): " + pdfPath.getFileName());
        }
        try (InputStream is = Files.newInputStream(pdfPath)) {
            byte[] header = is.readNBytes(5);
            String magic = new String(header, StandardCharsets.US_ASCII);
            if (!"%PDF-".equals(magic)) {
                throw new DocumentProcessingException("Invalid file signature (expected %PDF-): " + pdfPath.getFileName());
            }
        } catch (IOException e) {
            throw new DocumentProcessingException("Cannot read PDF header for " + pdfPath.getFileName(), e);
        }
    }

    public List<Document> extractPages(Path pdfPath) {
        try {
            PdfDocumentReaderConfig config = PdfDocumentReaderConfig.builder()
                    .withPagesPerDocument(1)
                    .build();
            PagePdfDocumentReader reader = new PagePdfDocumentReader(new FileSystemResource(pdfPath), config);
            List<Document> docs = reader.read();
            if (docs == null || docs.isEmpty()) {
                throw new DocumentProcessingException("No pages could be extracted from PDF: " + pdfPath.getFileName());
            }
            return docs;
        } catch (StackOverflowError | RuntimeException ex) {
            if (ex instanceof DocumentProcessingException dpe) {
                throw dpe;
            }
            log.warn("PagePdfDocumentReader failed on {} ({}). Falling back to Apache PDFBox PDFTextStripper.",
                    pdfPath.getFileName(), ex.getClass().getSimpleName());
            return extractPagesWithPdfBoxFallback(pdfPath);
        }
    }

    private List<Document> extractPagesWithPdfBoxFallback(Path pdfPath) {
        try (PDDocument pdDocument = Loader.loadPDF(pdfPath.toFile())) {
            int totalPages = pdDocument.getNumberOfPages();
            if (totalPages == 0) {
                throw new DocumentProcessingException("No pages could be extracted from PDF: " + pdfPath.getFileName());
            }
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(false);
            List<Document> pages = new ArrayList<>(totalPages);
            for (int p = 1; p <= totalPages; p++) {
                stripper.setStartPage(p);
                stripper.setEndPage(p);
                String text = stripper.getText(pdDocument);
                pages.add(new Document(text != null ? text : "", Map.of("page_number", p)));
            }
            log.info("PDFBox fallback extracted {} pages from {}", totalPages, pdfPath.getFileName());
            return pages;
        } catch (DocumentProcessingException dpe) {
            throw dpe;
        } catch (Exception ex) {
            throw new DocumentProcessingException(
                    "PDF extraction failed (possibly corrupted or password-protected): " + pdfPath.getFileName(), ex);
        }
    }

    public void verifyNotScannedPdf(List<Document> pageDocuments, String fileName) {
        long totalChars = pageDocuments.stream()
                .mapToLong(d -> d.getText() != null ? d.getText().trim().length() : 0)
                .sum();
        double avgChars = pageDocuments.isEmpty() ? 0 : (double) totalChars / pageDocuments.size();
        if (avgChars < ragProperties.getMinAvgCharsPerPage()) {
            throw new DocumentProcessingException(
                    "SCANNED_PDF_NOT_SUPPORTED: '" + fileName + "' has an average of "
                    + String.format(Locale.ROOT, "%.1f", avgChars)
                    + " extractable characters/page (OCR required)."
            );
        }
    }

    public List<Document> buildChunksWithMetadata(List<Document> pageDocuments, Manual manual, Vehicle vehicle) {
        // Approximate character target from token setting (~4 chars per token)
        int maxChunkChars = Math.max(400, ragProperties.getChunkSizeTokens() * 4);
        int overlapChars = Math.min(ragProperties.getChunkOverlapChars(), maxChunkChars / 3);
        int minChunkChars = ragProperties.getMinChunkSizeChars();

        List<Document> allChunks = new ArrayList<>();
        int pageIndex = 0;

        for (Document pageDoc : pageDocuments) {
            pageIndex++;
            int pageNumber = resolvePageNumber(pageDoc, pageIndex);
            String cleanedText = textCleaner.clean(pageDoc.getText());
            if (cleanedText.isBlank()) {
                continue;
            }
            String section = textCleaner.detectSectionHeading(cleanedText);
            List<String> textSegments = splitTextWithOverlap(cleanedText, maxChunkChars, overlapChars, minChunkChars);

            int chunkOrdinal = 0;
            for (String segment : textSegments) {
                chunkOrdinal++;
                Map<String, Object> metadata = new HashMap<>();
                metadata.put("vehicleId", vehicle.getId().toString());
                metadata.put("brand", vehicle.getBrand());
                metadata.put("model", vehicle.getModel());
                metadata.put("year", vehicle.getYear().toString());
                metadata.put("documentId", manual.getId().toString());
                metadata.put("documentType", manual.getDocumentType());
                metadata.put("manualTitle", manual.getTitle());
                metadata.put("fileName", manual.getFileName());
                metadata.put("pageNumber", pageNumber);
                metadata.put("section", section);
                metadata.put("language", manual.getLanguage());
                metadata.put("chunkIndex", chunkOrdinal);

                String deterministicId = UUID.nameUUIDFromBytes(
                        (manual.getId() + ":p" + pageNumber + ":c" + chunkOrdinal).getBytes(StandardCharsets.UTF_8)
                ).toString();

                allChunks.add(new Document(deterministicId, segment, metadata));
            }
        }
        return allChunks;
    }

    public List<String> splitTextWithOverlap(String text, int maxChars, int overlapChars, int minChars) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        if (text.length() <= maxChars) {
            return List.of(text);
        }

        List<String> chunks = new ArrayList<>();
        int start = 0;
        int len = text.length();

        while (start < len) {
            int end = Math.min(start + maxChars, len);
            if (end < len) {
                // Prefer breaking at paragraph, sentence, or whitespace boundary
                int breakPos = findBestBreakPoint(text, start, end);
                if (breakPos > start + minChars) {
                    end = breakPos;
                }
            }
            String chunk = text.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                chunks.add(chunk);
            }
            if (end >= len) {
                break;
            }
            int nextStart = Math.max(end - overlapChars, start + 1);
            // Avoid cutting in the middle of a word when backing up for overlap
            while (nextStart < end && !Character.isWhitespace(text.charAt(nextStart - 1))) {
                nextStart++;
            }
            start = (nextStart >= end) ? end : nextStart;
        }
        return chunks;
    }

    private int findBestBreakPoint(String text, int start, int end) {
        int paragraphBreak = text.lastIndexOf("\n\n", end);
        if (paragraphBreak > start + (end - start) / 2) {
            return paragraphBreak;
        }
        int lineBreak = text.lastIndexOf('\n', end);
        if (lineBreak > start + (end - start) / 2) {
            return lineBreak;
        }
        int sentenceBreak = text.lastIndexOf(". ", end);
        if (sentenceBreak > start + (end - start) / 2) {
            return sentenceBreak + 1;
        }
        int spaceBreak = text.lastIndexOf(' ', end);
        return spaceBreak > start ? spaceBreak : end;
    }

    private int resolvePageNumber(Document pageDoc, int fallbackPageNumber) {
        Object raw = pageDoc.getMetadata().get("page_number");
        if (raw instanceof Number n) {
            return n.intValue();
        }
        if (raw != null) {
            try {
                return Integer.parseInt(raw.toString());
            } catch (NumberFormatException ignored) {
                // fall through
            }
        }
        return fallbackPageNumber;
    }

    public String computeSha256(Path filePath) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream is = Files.newInputStream(filePath)) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = is.read(buffer)) != -1) {
                    digest.update(buffer, 0, read);
                }
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : digest.digest()) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (IOException | NoSuchAlgorithmException e) {
            throw new DocumentProcessingException("Failed to compute SHA-256 checksum for " + filePath.getFileName(), e);
        }
    }

    private long getFileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            throw new DocumentProcessingException("Cannot read file size for " + path, e);
        }
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return null;
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private ManualDto toDto(Manual m) {
        return new ManualDto(
                m.getId(),
                m.getVehicle().getId(),
                m.getTitle(),
                m.getFileName(),
                m.getDocumentType(),
                m.getLanguage(),
                m.getOfficialSourceUrl(),
                m.getPageCount(),
                m.getChunkCount(),
                m.getFileSizeBytes(),
                m.getStatus(),
                m.getIndexedAt()
        );
    }
}
