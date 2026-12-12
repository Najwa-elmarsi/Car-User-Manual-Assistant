package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.ChatMessageDto;
import com.carmanual.assistant.dto.ConversationSummaryDto;
import com.carmanual.assistant.entity.MessageRole;
import com.carmanual.assistant.exception.GlobalExceptionHandler;
import com.carmanual.assistant.service.ConversationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ConversationController.class)
@Import(GlobalExceptionHandler.class)
class ConversationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ConversationService conversationService;

    @Test
    void shouldListAllConversations() throws Exception {
        when(conversationService.getAllConversations()).thenReturn(List.of(
                new ConversationSummaryDto(1L, 2L, "Nissan Rogue (2023)", "Engine oil change interval", 2L, Instant.now(), Instant.now())
        ));

        mockMvc.perform(get("/api/conversations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].vehicleDisplayName").value("Nissan Rogue (2023)"))
                .andExpect(jsonPath("$[0].messageCount").value(2));
    }

    @Test
    void shouldReturnConversationMessages() throws Exception {
        when(conversationService.getConversationMessages(1L)).thenReturn(List.of(
                new ChatMessageDto(10L, MessageRole.USER, "When to change oil?", true, null, List.of(), Instant.now())
        ));

        mockMvc.perform(get("/api/conversations/1/messages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].role").value("USER"));
    }

    @Test
    void shouldDeleteConversation() throws Exception {
        mockMvc.perform(delete("/api/conversations/1"))
                .andExpect(status().isNoContent());

        verify(conversationService).deleteConversation(1L);
    }
}
