# Phase 3 — Conception et Modélisation UML Complète

Tous les diagrammes ci-dessous sont **strictement cohérents** avec les noms de classes, services, entités et endpoints réellement implémentés dans `backend/` et `mobile/`. Chaque diagramme fournit à la fois le code **PlantUML** (pour export haute qualité dans le mémoire) et une version **Mermaid** (rendu immédiat dans GitHub / Markdown).

---

## 1. Diagramme de cas d'utilisation (Use Case Diagram)

### Explication simple
L'utilisateur (conducteur) interagit uniquement avec le catalogue officiel déjà préparé : il choisit son véhicule, consulte les manuels associés, pose une question et vérifie les pages sources ou son historique. L'administrateur / pipeline backend gère l'ingestion des manuels stockés dans `data/manuals/` dans ChromaDB.
- Relation **`<<include>>`** : *Poser une question* inclut obligatoirement *Récupérer les passages pertinents (RAG)* et *Générer une réponse sourcée*.
- Relation **`<<extend>>`** : *Afficher une alerte sécurité critique* étend *Recevoir une réponse* uniquement lorsque la question concerne un voyant rouge ou une panne critique ; *Signaler information absente* étend *Recevoir une réponse* lorsque le seuil de similarité n'est pas atteint.

### Version Mermaid
```mermaid
flowchart LR
    User([Utilisateur / Conducteur])
    Admin([Administrateur Corpus])
    AI([Services IA Externes\nLLM & Embeddings])

    subgraph System["Car User Manual Assistant"]
        UC1(Consulter les véhicules)
        UC2(Sélectionner un véhicule)
        UC3(Consulter les manuels du véhicule)
        UC4(Poser une question)
        UC5(Rechercher dans ChromaDB\nfiltré par véhicule)
        UC6(Générer réponse sourcée)
        UC7(Consulter les pages sources)
        UC8(Consulter / supprimer l'historique)
        UC9(Afficher alerte sécurité critique)
        UC10(Signaler information absente)
        UC11(Ingérer / réindexer le corpus PDF)
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC7
    User --> UC8

    UC4 -. "<<include>>" .-> UC5
    UC4 -. "<<include>>" .-> UC6
    UC9 -. "<<extend>>" .-> UC6
    UC10 -. "<<extend>>" .-> UC5

    Admin --> UC11
    UC11 --> AI
    UC5 --> AI
    UC6 --> AI
```

### Version PlantUML
```plantuml
@startuml
left to right direction
actor "Utilisateur\n(Conducteur)" as User
actor "Administrateur\nCorpus" as Admin
actor "Services IA\n(Ollama / OpenAI)" as AI

rectangle "Car User Manual Assistant" {
  usecase "Consulter les véhicules" as UC1
  usecase "Sélectionner un véhicule" as UC2
  usecase "Consulter les manuels associés" as UC3
  usecase "Poser une question" as UC4
  usecase "Rechercher passages (ChromaDB)" as UC5
  usecase "Générer réponse sourcée" as UC6
  usecase "Consulter les sources (pages)" as UC7
  usecase "Consulter / supprimer historique" as UC8
  usecase "Afficher alerte sécurité critique" as UC9
  usecase "Signaler information introuvable" as UC10
  usecase "Ingérer / réindexer corpus PDF" as UC11
}

User --> UC1
User --> UC2
User --> UC3
User --> UC4
User --> UC7
User --> UC8

UC4 ..> UC5 : <<include>>
UC4 ..> UC6 : <<include>>
UC9 ..> UC6 : <<extend>>
UC10 ..> UC5 : <<extend>>

Admin --> UC11
UC11 --> AI
UC5 --> AI
UC6 --> AI
@enduml
```

---

## 2. Diagramme de classes (Class Diagram — Backend Spring Boot)

### Explication simple
On sépare nettement :
- **Les entités persistantes JPA (PostgreSQL)** : `Vehicle`, `Manual`, `ChatConversation`, `ChatMessage`.
- **Les DTO d'échange API** : `ChatRequest`, `ChatResponse`, `SourceReferenceDto`.
- **Les services métier et techniques** (non persistés en base) : `VehicleService`, `DocumentService`, `PdfTextCleaner`, `VectorStoreService`, `SafetyGuardService`, `RagService`, `ConversationService`.

### Version Mermaid
```mermaid
classDiagram
    class Vehicle {
        +Long id
        +String brand
        +String model
        +Integer year
        +String fuelType
        +String description
        +Instant createdAt
        +getDisplayName() String
    }

    class Manual {
        +Long id
        +String title
        +String fileName
        +String relativeFilePath
        +String documentType
        +String language
        +String officialSourceUrl
        +String sha256Hash
        +Integer pageCount
        +Integer chunkCount
        +ManualStatus status
        +Instant indexedAt
    }

    class ChatConversation {
        +Long id
        +String title
        +Instant createdAt
        +Instant updatedAt
    }

    class ChatMessage {
        +Long id
        +MessageRole role
        +String content
        +String sourcesJson
        +boolean grounded
        +String safetyWarning
        +Instant createdAt
    }

    class ChatRequest {
        +Long vehicleId
        +Long conversationId
        +String question
    }

    class ChatResponse {
        +Long conversationId
        +Long messageId
        +String answer
        +boolean grounded
        +String safetyWarning
        +List~SourceReferenceDto~ sources
        +long latencyMs
    }

    class SourceReferenceDto {
        +Long documentId
        +String manualTitle
        +Integer pageNumber
        +String section
        +Double similarityScore
        +String excerpt
    }

    class DocumentService {
        +ingestAllPendingManuals(boolean) List~IngestionResultDto~
        +ingestManual(Long, boolean) IngestionResultDto
        +validatePdfFile(Path) void
        +extractPages(Path) List~Document~
        +buildChunksWithMetadata(List, Manual, Vehicle) List~Document~
    }

    class VectorStoreService {
        +addDocuments(List~Document~) void
        +deleteByDocumentId(Long) void
        +searchRelevantChunks(String, Vehicle) List~Document~
        +buildStrictVehicleFilter(Vehicle) Filter.Expression
    }

    class RagService {
        +askQuestion(ChatRequest) ChatResponse
    }

    class SafetyGuardService {
        +containsPromptInjection(String) boolean
        +isCriticalSafetyQuery(String, String) boolean
        +buildSafetyWarning(String, String) String
    }

    Vehicle "1" --> "0..*" Manual : possesses
    Vehicle "1" --> "0..*" ChatConversation : scopes
    ChatConversation "1" *-- "0..*" ChatMessage : contains
    ChatResponse "1" --> "0..*" SourceReferenceDto : cites
    RagService --> VectorStoreService : retrieves chunks
    RagService --> SafetyGuardService : validates & alerts
    RagService --> ChatRequest : consumes
    RagService --> ChatResponse : produces
    DocumentService --> VectorStoreService : stores embeddings
```

### Version PlantUML
```plantuml
@startuml
skinparam classAttributeIconSize 0

package "entity (PostgreSQL)" {
  class Vehicle {
    -id: Long
    -brand: String
    -model: String
    -year: Integer
    -fuelType: String
    -description: String
    +getDisplayName(): String
  }
  class Manual {
    -id: Long
    -title: String
    -fileName: String
    -relativeFilePath: String
    -documentType: String
    -language: String
    -sha256Hash: String
    -pageCount: Integer
    -chunkCount: Integer
    -status: ManualStatus
  }
  class ChatConversation {
    -id: Long
    -title: String
    -createdAt: Instant
    -updatedAt: Instant
  }
  class ChatMessage {
    -id: Long
    -role: MessageRole
    -content: String
    -sourcesJson: String
    -grounded: boolean
    -safetyWarning: String
  }
}

package "service" {
  class DocumentService {
    +ingestManual(manualId: Long, force: boolean): IngestionResultDto
    +validatePdfFile(pdfPath: Path): void
    +extractPages(pdfPath: Path): List<Document>
    +buildChunksWithMetadata(...): List<Document>
  }
  class VectorStoreService {
    +addDocuments(docs: List<Document>): void
    +searchRelevantChunks(query: String, vehicle: Vehicle): List<Document>
    +deleteByDocumentId(docId: Long): void
  }
  class SafetyGuardService {
    +containsPromptInjection(input: String): boolean
    +buildSafetyWarning(q: String, a: String): String
  }
  class RagService {
    +askQuestion(request: ChatRequest): ChatResponse
  }
  class ConversationService {
    +getOrCreateConversation(...): ChatConversation
    +saveMessage(...): ChatMessage
  }
}

Vehicle "1" -- "0..*" Manual
Vehicle "1" -- "0..*" ChatConversation
ChatConversation "1" *-- "0..*" ChatMessage
DocumentService --> VectorStoreService
RagService --> VectorStoreService
RagService --> SafetyGuardService
RagService --> ConversationService
@enduml
```

---

## 3. Diagrammes de séquence (Sequence Diagrams)

### 3.1 Sélection d'un véhicule
```mermaid
sequenceDiagram
    actor User
    participant App as React Native (Expo)
    participant VC as VehicleController
    participant VS as VehicleService
    participant DB as PostgreSQL

    User->>App: Ouvre l'écran "Vehicles"
    App->>VC: GET /api/vehicles
    VC->>VS: getAllVehicles()
    VS->>DB: findAllByOrderByBrandAsc...()
    DB-->>VS: List<Vehicle> + counts
    VS-->>VC: List<VehicleDto>
    VC-->>App: 200 OK (JSON)
    User->>App: Sélectionne "Ford Escape (2022)"
    App->>VC: GET /api/vehicles/1 + GET /api/manuals/vehicle/1
    VC-->>App: Détails véhicule + manuels indexés
```

### 3.2 Ingestion d'un manuel officiel du corpus dans ChromaDB
```mermaid
sequenceDiagram
    actor Admin
    participant MC as ManualController
    participant DS as DocumentService
    participant PDF as PagePdfDocumentReader (PDFBox)
    participant Clean as PdfTextCleaner
    participant VS as VectorStoreService
    participant Embed as EmbeddingModel
    participant Chroma as ChromaDB
    participant DB as PostgreSQL

    Admin->>MC: POST /api/manuals/ingest
    MC->>DS: ingestManual(id, forceReindex)
    DS->>DS: validatePdfFile (%PDF-, taille) + computeSha256()
    DS->>PDF: read() page par page
    PDF-->>DS: List<Document> (avec page_number)
    DS->>DS: verifyNotScannedPdf()
    DS->>Clean: clean(text) + detectSectionHeading()
    DS->>DS: splitTextWithOverlap() + ajout métadonnées
    DS->>VS: addDocuments(chunks par lots de 50)
    VS->>Embed: embed(batch)
    Embed-->>VS: vecteurs float[]
    VS->>Chroma: upsert(id, vector, text, metadata)
    DS->>DB: update Manual (INDEXED, pageCount, chunkCount, sha256)
    DS-->>MC: IngestionResultDto
    MC-->>Admin: 200 OK
```

### 3.3 Question utilisateur et réponse RAG sourcée
```mermaid
sequenceDiagram
    actor User
    participant App as React Native (Expo)
    participant CC as ChatController
    participant RAG as RagService
    participant Guard as SafetyGuardService
    participant VS as VectorStoreService
    participant Embed as EmbeddingModel
    participant Chroma as ChromaDB
    participant LLM as ChatClient (LLM)
    participant DB as PostgreSQL

    User->>App: "When should I change the engine oil?"
    App->>CC: POST /api/chat/ask {vehicleId: 1, question}
    CC->>RAG: askQuestion(request)
    RAG->>Guard: containsPromptInjection(question)
    Guard-->>RAG: false (OK)
    RAG->>DB: saveMessage(USER)
    RAG->>VS: searchRelevantChunks(question, Ford Escape 2022)
    VS->>Embed: embed(question)
    Embed-->>VS: query vector
    VS->>Chroma: similaritySearch(topK=5, threshold=0.45, filter=vehicleId&brand&model&year)
    Chroma-->>VS: Chunks pertinents (Page 412, ...)
    VS-->>RAG: List<Document>
    RAG->>RAG: Construit PromptTemplate strict + contexte
    RAG->>LLM: call(systemPrompt, userQuestion)
    LLM-->>RAG: Réponse ancrée + citations [Page 412]
    RAG->>Guard: buildSafetyWarning(question, answer)
    RAG->>DB: saveMessage(ASSISTANT, sourcesJson, grounded=true)
    RAG-->>CC: ChatResponse
    CC-->>App: 200 OK (answer + sources[] + safetyWarning)
    App-->>User: Affiche réponse + badge vérifié + pages sources
```

### 3.4 Gestion d'une question sans information pertinente (Anti-hallucination)
```mermaid
sequenceDiagram
    actor User
    participant App as React Native (Expo)
    participant RAG as RagService
    participant VS as VectorStoreService
    participant Chroma as ChromaDB
    participant DB as PostgreSQL

    User->>App: "Quelle assurance auto choisir ?"
    App->>RAG: POST /api/chat/ask
    RAG->>VS: searchRelevantChunks(question, vehicle)
    VS->>Chroma: similaritySearch(threshold=0.45)
    Chroma-->>VS: [] (aucun passage au-dessus du seuil)
    VS-->>RAG: Liste vide
    Note over RAG: Le LLM n'est PAS appelé -> 0 hallucination
    RAG->>DB: saveMessage(ASSISTANT, grounded=false, sources=[])
    RAG-->>App: ChatResponse(grounded=false, refusalMessage)
    App-->>User: Badge "Not Found in Manual" + message honnête
```

---

## 4. Diagramme d'architecture globale & Composants
```mermaid
flowchart TB
    subgraph Mobile["Application Mobile (React Native / Expo / TypeScript)"]
        UI[Screens: Home, Vehicles, Details, Chat, History, Settings]
        Ctx[VehicleContext]
        Api[Axios API Client - Aucune clé IA]
        UI --> Ctx
        UI --> Api
    end

    subgraph Backend["Backend Java 21 / Spring Boot 3.4.5 / Spring AI 1.1.2"]
        Ctrl[REST Controllers + Swagger/OpenAPI + GlobalExceptionHandler]
        Svc[Services: VehicleService, ConversationService, SafetyGuardService]
        Ing[DocumentService + PdfTextCleaner + PagePdfDocumentReader]
        Rag[RagService + VectorStoreService]
        Repo[Spring Data JPA Repositories]
        Ctrl --> Svc
        Ctrl --> Ing
        Ctrl --> Rag
        Svc --> Repo
        Ing --> Repo
        Rag --> Repo
    end

    subgraph Storage["Données & Infrastructure (Docker)"]
        Files[(data/manuals/\n7 PDF Officiels)]
        PG[(PostgreSQL 16\nVéhicules, Manuels, Historique)]
        Chroma[(ChromaDB\nEmbeddings & Métadonnées)]
    end

    subgraph AI["Fournisseur IA Configurable"]
        Model[Ollama local ou OpenAI API\nChatModel + EmbeddingModel]
    end

    Api -- HTTPS / JSON --> Ctrl
    Ing -- Lecture locale --> Files
    Repo --> PG
    Ing --> Chroma
    Rag --> Chroma
    Ing --> Model
    Rag --> Model
```

---

## 5. Diagramme de déploiement
```mermaid
flowchart LR
    subgraph Phone["Smartphone / Émulateur"]
        Expo[Expo Go / Build Android-iOS\nReact Native App]
    end

    subgraph Host["Serveur / Machine de développement (Docker Compose)"]
        SB[Conteneur / JVM Spring Boot\nPort 8080]
        PG[(Conteneur PostgreSQL 16\nPort 5432 + Volume)]
        CH[(Conteneur ChromaDB\nPort 8000 + Volume)]
        FS[Volume Montage Lecture Seule\n./data/manuals]
        OL[Conteneur Ollama optionnel\nPort 11434]
    end

    subgraph Cloud["Alternative Cloud (Optionnelle)"]
        OAI[OpenAI API HTTPS]
    end

    Expo -- REST/JSON :8080 --> SB
    SB -- JDBC :5432 --> PG
    SB -- HTTP REST :8000 --> CH
    SB -- File I/O --> FS
    SB -. AI_PROVIDER=ollama .-> OL
    SB -. AI_PROVIDER=openai .-> OAI
```
