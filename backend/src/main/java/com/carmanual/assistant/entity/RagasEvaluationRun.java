package com.carmanual.assistant.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ragas_evaluation_runs")
public class RagasEvaluationRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RagasEvaluationStatus status = RagasEvaluationStatus.PENDING;

    @Column(nullable = false, length = 50)
    private String mode = "BENCHMARK";

    @Column(length = 120)
    private String chatModel;

    @Column(length = 120)
    private String embeddingModel;

    private Long vehicleFilterId;

    private Integer totalSamples = 0;

    private Integer evaluatedSamples = 0;

    private Double faithfulness;

    private Double answerRelevancy;

    private Double contextPrecision;

    private Double contextRecall;

    private Double overallScore;

    @Column(columnDefinition = "TEXT")
    private String resultsJson;

    @Column(length = 1000)
    private String errorMessage;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant completedAt;

    public RagasEvaluationRun() {}

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public RagasEvaluationStatus getStatus() { return status; }
    public void setStatus(RagasEvaluationStatus status) { this.status = status; }

    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }

    public String getChatModel() { return chatModel; }
    public void setChatModel(String chatModel) { this.chatModel = chatModel; }

    public String getEmbeddingModel() { return embeddingModel; }
    public void setEmbeddingModel(String embeddingModel) { this.embeddingModel = embeddingModel; }

    public Long getVehicleFilterId() { return vehicleFilterId; }
    public void setVehicleFilterId(Long vehicleFilterId) { this.vehicleFilterId = vehicleFilterId; }

    public Integer getTotalSamples() { return totalSamples; }
    public void setTotalSamples(Integer totalSamples) { this.totalSamples = totalSamples; }

    public Integer getEvaluatedSamples() { return evaluatedSamples; }
    public void setEvaluatedSamples(Integer evaluatedSamples) { this.evaluatedSamples = evaluatedSamples; }

    public Double getFaithfulness() { return faithfulness; }
    public void setFaithfulness(Double faithfulness) { this.faithfulness = faithfulness; }

    public Double getAnswerRelevancy() { return answerRelevancy; }
    public void setAnswerRelevancy(Double answerRelevancy) { this.answerRelevancy = answerRelevancy; }

    public Double getContextPrecision() { return contextPrecision; }
    public void setContextPrecision(Double contextPrecision) { this.contextPrecision = contextPrecision; }

    public Double getContextRecall() { return contextRecall; }
    public void setContextRecall(Double contextRecall) { this.contextRecall = contextRecall; }

    public Double getOverallScore() { return overallScore; }
    public void setOverallScore(Double overallScore) { this.overallScore = overallScore; }

    public String getResultsJson() { return resultsJson; }
    public void setResultsJson(String resultsJson) { this.resultsJson = resultsJson; }

    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
