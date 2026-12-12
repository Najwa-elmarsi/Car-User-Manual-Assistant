package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.ChatRequest;
import com.carmanual.assistant.dto.ChatResponse;
import com.carmanual.assistant.service.RagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@Tag(name = "Chat Assistant (RAG)", description = "Ask natural-language questions grounded in the selected vehicle's official manual")
public class ChatController {

    private final RagService ragService;

    public ChatController(RagService ragService) {
        this.ragService = ragService;
    }

    @PostMapping("/ask")
    @Operation(summary = "Ask a question about the selected vehicle and receive a sourced RAG answer")
    public ResponseEntity<ChatResponse> ask(@Valid @RequestBody ChatRequest request) {
        return ResponseEntity.ok(ragService.askQuestion(request));
    }
}
