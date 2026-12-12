package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.ChatRequest;
import com.carmanual.assistant.dto.ChatResponse;
import com.carmanual.assistant.dto.SourceReferenceDto;
import com.carmanual.assistant.exception.GlobalExceptionHandler;
import com.carmanual.assistant.service.RagService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ChatController.class)
@Import(GlobalExceptionHandler.class)
class ChatControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private RagService ragService;

    @Test
    void shouldReturnGroundedChatResponseWithSources() throws Exception {
        ChatResponse mockResp = new ChatResponse(
                10L, 20L, 1L, "Ford Escape (2022)",
                "What is the recommended tire pressure?",
                "Check the Tire and Loading Information label on the driver door jamb [Page 345].",
                true,
                null,
                List.of(new SourceReferenceDto(1L, "2022 Ford Escape Owner's Manual (EN)",
                        "ford_escape_2022_owners_manual_en.pdf", 345, "Wheels and Tires", "en", 0.88,
                        "The recommended cold tire inflation pressure is listed on the label...")),
                420L,
                Instant.now()
        );
        when(ragService.askQuestion(any(ChatRequest.class))).thenReturn(mockResp);

        mockMvc.perform(post("/api/chat/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ChatRequest(1L, null, "What is the recommended tire pressure?"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grounded").value(true))
                .andExpect(jsonPath("$.sources[0].pageNumber").value(345))
                .andExpect(jsonPath("$.vehicleDisplayName").value("Ford Escape (2022)"));
    }

    @Test
    void shouldReturn400WhenQuestionIsBlank() throws Exception {
        mockMvc.perform(post("/api/chat/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vehicleId\": 1, \"question\": \"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }
}
