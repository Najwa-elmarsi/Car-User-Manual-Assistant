package com.carmanual.assistant.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.rag")
public class RagProperties {

    private String corpusBasePath = "../data/manuals";
    private boolean autoIngestOnStartup = false;
    private int chunkSizeTokens = 600;
    private int minChunkSizeChars = 180;
    private int chunkOverlapChars = 120;
    private int topK = 5;
    private double similarityThreshold = 0.45;
    private long maxPdfSizeBytes = 52_428_800L;
    private int minAvgCharsPerPage = 30;

    public String getCorpusBasePath() { return corpusBasePath; }
    public void setCorpusBasePath(String corpusBasePath) { this.corpusBasePath = corpusBasePath; }

    public boolean isAutoIngestOnStartup() { return autoIngestOnStartup; }
    public void setAutoIngestOnStartup(boolean autoIngestOnStartup) { this.autoIngestOnStartup = autoIngestOnStartup; }

    public int getChunkSizeTokens() { return chunkSizeTokens; }
    public void setChunkSizeTokens(int chunkSizeTokens) { this.chunkSizeTokens = chunkSizeTokens; }

    public int getMinChunkSizeChars() { return minChunkSizeChars; }
    public void setMinChunkSizeChars(int minChunkSizeChars) { this.minChunkSizeChars = minChunkSizeChars; }

    public int getChunkOverlapChars() { return chunkOverlapChars; }
    public void setChunkOverlapChars(int chunkOverlapChars) { this.chunkOverlapChars = chunkOverlapChars; }

    public int getTopK() { return topK; }
    public void setTopK(int topK) { this.topK = topK; }

    public double getSimilarityThreshold() { return similarityThreshold; }
    public void setSimilarityThreshold(double similarityThreshold) { this.similarityThreshold = similarityThreshold; }

    public long getMaxPdfSizeBytes() { return maxPdfSizeBytes; }
    public void setMaxPdfSizeBytes(long maxPdfSizeBytes) { this.maxPdfSizeBytes = maxPdfSizeBytes; }

    public int getMinAvgCharsPerPage() { return minAvgCharsPerPage; }
    public void setMinAvgCharsPerPage(int minAvgCharsPerPage) { this.minAvgCharsPerPage = minAvgCharsPerPage; }
}
