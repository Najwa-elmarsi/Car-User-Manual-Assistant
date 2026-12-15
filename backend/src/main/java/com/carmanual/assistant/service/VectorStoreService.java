package com.carmanual.assistant.service;

import com.carmanual.assistant.config.RagProperties;
import com.carmanual.assistant.entity.Vehicle;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Dedicated abstraction over ChromaDB VectorStore to enforce strict vehicle metadata
 * filtering and isolate vector operations from business and generation logic.
 */
@Service
public class VectorStoreService {

    private static final Logger log = LoggerFactory.getLogger(VectorStoreService.class);

    private final VectorStore vectorStore;
    private final RagProperties ragProperties;

    public VectorStoreService(VectorStore vectorStore, RagProperties ragProperties) {
        this.vectorStore = vectorStore;
        this.ragProperties = ragProperties;
    }

    public void addDocuments(List<Document> documents) {
        if (documents == null || documents.isEmpty()) {
            return;
        }
        // Small batches (15) prevent Ollama runner EOF/OOM on CPU and keep cloud embeddings fast
        int batchSize = 15;
        for (int i = 0; i < documents.size(); i += batchSize) {
            int end = Math.min(i + batchSize, documents.size());
            List<Document> batch = documents.subList(i, end);
            addBatchWithRetry(batch, i + 1, end, documents.size());
        }
    }

    private void addBatchWithRetry(List<Document> batch, int from, int to, int total) {
        int maxAttempts = 5;
        long backoffMs = 3_000L;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                vectorStore.add(batch);
                log.debug("Indexed batch {}-{} / {} chunks in ChromaDB", from, to, total);
                return;
            } catch (RuntimeException ex) {
                String msg = ex.getMessage() != null ? ex.getMessage() : "";
                boolean retryable = msg.contains("429") || msg.contains("RESOURCE_EXHAUSTED")
                        || msg.contains("503") || msg.contains("500") || msg.contains("timed out")
                        || msg.contains("EOF") || msg.contains("Connection reset");
                if (!retryable || attempt == maxAttempts) {
                    throw ex;
                }
                log.warn("Transient embedding error on batch {}-{} (attempt {}/{}): {}. Retrying in {}ms...",
                        from, to, attempt, maxAttempts, msg, backoffMs);
                sleepQuietly(backoffMs);
                backoffMs = Math.min(backoffMs * 2, 30_000L);
            }
        }
    }

    private void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    public void deleteByDocumentId(Long documentId) {
        FilterExpressionBuilder b = new FilterExpressionBuilder();
        Filter.Expression filter = b.eq("documentId", documentId.toString()).build();
        vectorStore.delete(filter);
        log.info("Deleted vector chunks in ChromaDB for documentId={}", documentId);
    }

    public List<Document> searchRelevantChunks(String query, Vehicle vehicle) {
        Filter.Expression vehicleFilter = buildStrictVehicleFilter(vehicle);

        SearchRequest request = SearchRequest.builder()
                .query(query)
                .topK(ragProperties.getTopK())
                .similarityThreshold(ragProperties.getSimilarityThreshold())
                .filterExpression(vehicleFilter)
                .build();

        List<Document> results = vectorStore.similaritySearch(request);
        return results != null ? results : List.of();
    }

    public Filter.Expression buildStrictVehicleFilter(Vehicle vehicle) {
        FilterExpressionBuilder b = new FilterExpressionBuilder();
        return b.and(
                b.and(
                        b.eq("vehicleId", vehicle.getId().toString()),
                        b.eq("brand", vehicle.getBrand())
                ),
                b.and(
                        b.eq("model", vehicle.getModel()),
                        b.eq("year", vehicle.getYear().toString())
                )
        ).build();
    }
}
