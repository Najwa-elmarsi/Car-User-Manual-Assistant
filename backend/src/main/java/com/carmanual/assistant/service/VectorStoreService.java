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
        // Batch writes to avoid overloading ChromaDB / embedding API payloads on large 500-page manuals
        int batchSize = 50;
        for (int i = 0; i < documents.size(); i += batchSize) {
            int end = Math.min(i + batchSize, documents.size());
            List<Document> batch = documents.subList(i, end);
            vectorStore.add(batch);
            log.debug("Indexed batch {}-{} / {} chunks in ChromaDB", i + 1, end, documents.size());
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
