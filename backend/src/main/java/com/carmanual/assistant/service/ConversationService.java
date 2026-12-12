package com.carmanual.assistant.service;

import com.carmanual.assistant.dto.ChatMessageDto;
import com.carmanual.assistant.dto.ConversationSummaryDto;
import com.carmanual.assistant.dto.SourceReferenceDto;
import com.carmanual.assistant.entity.ChatConversation;
import com.carmanual.assistant.entity.ChatMessage;
import com.carmanual.assistant.entity.MessageRole;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.repository.ChatConversationRepository;
import com.carmanual.assistant.repository.ChatMessageRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ConversationService {

    private static final Logger log = LoggerFactory.getLogger(ConversationService.class);

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final ObjectMapper objectMapper;

    public ConversationService(ChatConversationRepository conversationRepository,
                               ChatMessageRepository messageRepository,
                               ObjectMapper objectMapper) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public ChatConversation getOrCreateConversation(Long conversationId, Vehicle vehicle, String firstQuestion) {
        if (conversationId != null) {
            ChatConversation existing = conversationRepository.findById(conversationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Conversation not found with id: " + conversationId));
            if (!existing.getVehicle().getId().equals(vehicle.getId())) {
                throw new IllegalArgumentException(
                        "Conversation " + conversationId + " belongs to a different vehicle (" + existing.getVehicle().getDisplayName() + "). Start a new conversation for " + vehicle.getDisplayName() + "."
                );
            }
            return existing;
        }
        String title = buildTitle(firstQuestion);
        return conversationRepository.save(new ChatConversation(vehicle, title));
    }

    @Transactional
    public ChatMessage saveMessage(ChatConversation conversation, MessageRole role, String content,
                                   List<SourceReferenceDto> sources, boolean grounded, String safetyWarning) {
        String sourcesJson = serializeSources(sources);
        ChatMessage saved = messageRepository.save(
                new ChatMessage(conversation, role, content, sourcesJson, grounded, safetyWarning)
        );
        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> getAllConversations() {
        return conversationRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> getConversationsByVehicle(Long vehicleId) {
        return conversationRepository.findByVehicleIdOrderByUpdatedAtDesc(vehicleId).stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getConversationMessages(Long conversationId) {
        if (!conversationRepository.existsById(conversationId)) {
            throw new ResourceNotFoundException("Conversation not found with id: " + conversationId);
        }
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId).stream()
                .map(this::toMessageDto)
                .toList();
    }

    @Transactional
    public void deleteConversation(Long conversationId) {
        if (!conversationRepository.existsById(conversationId)) {
            throw new ResourceNotFoundException("Conversation not found with id: " + conversationId);
        }
        conversationRepository.deleteById(conversationId);
    }

    private ConversationSummaryDto toSummaryDto(ChatConversation c) {
        long count = messageRepository.countByConversationId(c.getId());
        return new ConversationSummaryDto(
                c.getId(),
                c.getVehicle().getId(),
                c.getVehicle().getDisplayName(),
                c.getTitle(),
                count,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private ChatMessageDto toMessageDto(ChatMessage m) {
        return new ChatMessageDto(
                m.getId(),
                m.getRole(),
                m.getContent(),
                m.isGrounded(),
                m.getSafetyWarning(),
                deserializeSources(m.getSourcesJson()),
                m.getCreatedAt()
        );
    }

    private String buildTitle(String question) {
        if (question == null || question.isBlank()) {
            return "Vehicle Manual Inquiry";
        }
        String trimmed = question.trim();
        return trimmed.length() <= 70 ? trimmed : trimmed.substring(0, 67) + "...";
    }

    private String serializeSources(List<SourceReferenceDto> sources) {
        if (sources == null || sources.isEmpty()) {
            return "[]";
        }
        try {
            return objectMapper.writeValueAsString(sources);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize source references", e);
            return "[]";
        }
    }

    private List<SourceReferenceDto> deserializeSources(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException e) {
            log.warn("Failed to deserialize source references", e);
            return List.of();
        }
    }
}
