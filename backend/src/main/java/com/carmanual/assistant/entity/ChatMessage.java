package com.carmanual.assistant.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id", nullable = false)
    private ChatConversation conversation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MessageRole role;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(columnDefinition = "TEXT")
    private String sourcesJson;

    @Column(nullable = false)
    private boolean grounded = true;

    @Column(length = 500)
    private String safetyWarning;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public ChatMessage() {}

    public ChatMessage(ChatConversation conversation, MessageRole role, String content,
                       String sourcesJson, boolean grounded, String safetyWarning) {
        this.conversation = conversation;
        this.role = role;
        this.content = content;
        this.sourcesJson = sourcesJson;
        this.grounded = grounded;
        this.safetyWarning = safetyWarning;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ChatConversation getConversation() { return conversation; }
    public void setConversation(ChatConversation conversation) { this.conversation = conversation; }

    public MessageRole getRole() { return role; }
    public void setRole(MessageRole role) { this.role = role; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getSourcesJson() { return sourcesJson; }
    public void setSourcesJson(String sourcesJson) { this.sourcesJson = sourcesJson; }

    public boolean isGrounded() { return grounded; }
    public void setGrounded(boolean grounded) { this.grounded = grounded; }

    public String getSafetyWarning() { return safetyWarning; }
    public void setSafetyWarning(String safetyWarning) { this.safetyWarning = safetyWarning; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
