package com.carmanual.assistant.config;

import com.carmanual.assistant.entity.Manual;
import com.carmanual.assistant.entity.ManualStatus;
import com.carmanual.assistant.entity.Vehicle;
import com.carmanual.assistant.repository.ManualRepository;
import com.carmanual.assistant.repository.VehicleRepository;
import com.carmanual.assistant.service.DocumentService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.file.Path;
import java.util.List;

/**
 * Seeds the curated vehicle catalog and pre-loaded official manuals from corpus-catalog.json.
 * End users do NOT upload manuals; all official PDFs are curated and stored in data/manuals/.
 */
@Component
@Profile("!test")
public class CorpusCatalogSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CorpusCatalogSeeder.class);

    private final VehicleRepository vehicleRepository;
    private final ManualRepository manualRepository;
    private final DocumentService documentService;
    private final RagProperties ragProperties;
    private final ObjectMapper objectMapper;

    public CorpusCatalogSeeder(VehicleRepository vehicleRepository,
                               ManualRepository manualRepository,
                               DocumentService documentService,
                               RagProperties ragProperties,
                               ObjectMapper objectMapper) {
        this.vehicleRepository = vehicleRepository;
        this.manualRepository = manualRepository;
        this.documentService = documentService;
        this.ragProperties = ragProperties;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        ClassPathResource catalogResource = new ClassPathResource("corpus-catalog.json");
        if (!catalogResource.exists()) {
            log.warn("corpus-catalog.json not found on classpath; skipping catalog seeding.");
            return;
        }

        List<CatalogVehicle> entries;
        try (InputStream is = catalogResource.getInputStream()) {
            entries = objectMapper.readValue(is, new TypeReference<>() {});
        }

        for (CatalogVehicle entry : entries) {
            Vehicle vehicle = vehicleRepository
                    .findByBrandIgnoreCaseAndModelIgnoreCaseAndYear(entry.brand(), entry.model(), entry.year())
                    .orElseGet(() -> vehicleRepository.save(new Vehicle(
                            entry.brand(), entry.model(), entry.year(), entry.fuelType(), entry.description()
                    )));

            if (entry.manuals() == null) continue;
            for (CatalogManual cm : entry.manuals()) {
                manualRepository.findByRelativeFilePath(cm.relativeFilePath())
                        .orElseGet(() -> {
                            Manual m = new Manual();
                            m.setVehicle(vehicle);
                            m.setTitle(cm.title());
                            m.setRelativeFilePath(cm.relativeFilePath());
                            m.setFileName(Path.of(cm.relativeFilePath()).getFileName().toString());
                            m.setDocumentType(cm.documentType());
                            m.setLanguage(cm.language());
                            m.setOfficialSourceUrl(cm.officialSourceUrl());
                            m.setStatus(ManualStatus.PENDING);
                            return manualRepository.save(m);
                        });
            }
        }
        log.info("Curated corpus catalog synchronized ({} vehicles registered).", vehicleRepository.count());

        if (ragProperties.isAutoIngestOnStartup()) {
            log.info("auto-ingest-on-startup=true: indexing all pending curated manuals into ChromaDB...");
            documentService.ingestAllPendingManuals(false);
        }
    }

    private record CatalogVehicle(
            String brand,
            String model,
            Integer year,
            String fuelType,
            String description,
            List<CatalogManual> manuals
    ) {}

    private record CatalogManual(
            String title,
            String relativeFilePath,
            String documentType,
            String language,
            String officialSourceUrl
    ) {}
}
