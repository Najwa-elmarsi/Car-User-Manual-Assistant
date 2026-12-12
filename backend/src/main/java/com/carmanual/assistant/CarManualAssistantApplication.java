package com.carmanual.assistant;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class CarManualAssistantApplication {

    public static void main(String[] args) {
        SpringApplication.run(CarManualAssistantApplication.class, args);
    }
}
