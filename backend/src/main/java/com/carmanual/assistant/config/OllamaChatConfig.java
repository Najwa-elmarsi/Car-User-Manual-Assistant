package com.carmanual.assistant.config;

import org.springframework.ai.chat.client.ChatClientCustomizer;
import org.springframework.ai.ollama.api.OllamaChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Optimizes local Ollama chat execution (e.g. llama3.2:3b on CPU) by disabling
 * verbose hidden thinking tokens and bounding output length/context window.
 */
@Configuration
@ConditionalOnProperty(name = "spring.ai.model.chat", havingValue = "ollama")
public class OllamaChatConfig {

    @Bean
    public ChatClientCustomizer ollamaChatClientCustomizer(
            @Value("${spring.ai.ollama.chat.options.model:llama3.2:3b}") String chatModel,
            @Value("${spring.ai.ollama.chat.options.temperature:0.1}") Double temperature) {
        return builder -> builder.defaultOptions(
                OllamaChatOptions.builder()
                        .model(chatModel)
                        .temperature(temperature)
                        .disableThinking()
                        .numPredict(384)
                        .numCtx(4096)
                        .build()
        );
    }
}
