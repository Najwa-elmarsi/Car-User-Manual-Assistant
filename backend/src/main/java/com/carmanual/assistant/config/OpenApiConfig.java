package com.carmanual.assistant.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI carManualOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Car User Manual Assistant API")
                        .version("1.0.0")
                        .description("REST API for querying curated official automotive user manuals using Spring AI RAG and ChromaDB.")
                        .contact(new Contact().name("Master Qualite Logicielle - Car User Manual Assistant")));
    }
}
