package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.ChatMessageDto;
import com.carmanual.assistant.dto.ConversationSummaryDto;
import com.carmanual.assistant.service.ConversationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/conversations")
@Tag(name = "Conversations", description = "Browse and manage chat history")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @GetMapping
    @Operation(summary = "List all conversations sorted by most recent activity")
    public ResponseEntity<List<ConversationSummaryDto>> getAllConversations() {
        return ResponseEntity.ok(conversationService.getAllConversations());
    }

    @GetMapping("/vehicle/{vehicleId}")
    @Operation(summary = "List conversations for a specific vehicle")
    public ResponseEntity<List<ConversationSummaryDto>> getConversationsByVehicle(@PathVariable Long vehicleId) {
        return ResponseEntity.ok(conversationService.getConversationsByVehicle(vehicleId));
    }

    @GetMapping("/{id}/messages")
    @Operation(summary = "Get all messages and source references for a conversation")
    public ResponseEntity<List<ChatMessageDto>> getMessages(@PathVariable Long id) {
        return ResponseEntity.ok(conversationService.getConversationMessages(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a conversation and its messages")
    public ResponseEntity<Void> deleteConversation(@PathVariable Long id) {
        conversationService.deleteConversation(id);
        return ResponseEntity.noContent().build();
    }
}
