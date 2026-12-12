# Car User Manual Assistant

> **Projet académique — Master Qualité Logicielle**  
> Application mobile intelligente (**React Native / Expo / TypeScript**) connectée à un backend **Java 21 / Spring Boot / Spring AI** et à une base vectorielle **ChromaDB**, permettant d'interroger les manuels officiels pré-curatés des véhicules avec des réponses **ancrées, sourcées (manuel + page) et sécurisées**.

---

## Architecture globale

```text
car-user-manual-assistant/
├── data/
│   ├── corpus_inventory.md        # Inventaire vérifié (sources officielles, pages réelles, SHA-256)
│   ├── rag_eval_dataset.json      # Jeu de 12 questions de référence pour l'évaluation RAG
│   └── manuals/                   # 7 PDF officiels téléchargés localement (ignorés par Git)
│       ├── ford/
│       ├── hyundai/
│       ├── mazda/
│       └── nissan/
├── backend/                       # Java 21 + Spring Boot 3.4.5 + Spring AI 1.1.2 + ChromaDB + PostgreSQL
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/
│       ├── main/java/com/carmanual/assistant/
│       └── test/java/com/carmanual/assistant/
├── mobile/                        # React Native + Expo + TypeScript + React Navigation + Axios + Jest
│   ├── package.json
│   ├── App.tsx
│   └── src/
├── docs/                          # Documentation complète du projet (Phases 1 à 10)
│   ├── 01-specifications.md
│   ├── 03-uml-diagrams.md
│   ├── 04-rag-architecture.md
│   ├── 05-api-reference.md
│   ├── 07-testing-and-rag-eval.md
│   ├── 08-security-safety.md
│   ├── 09-deployment.md
│   └── 10-academic-report-and-defense.md
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

## Fonctionnalités clés

- **Catalogue officiel pré-curaté** : L'utilisateur final n'a pas besoin d'importer de PDF. Les manuels officiels constructeurs sont vérifiés, stockés dans `data/manuals/` et indexés côté backend (`DocumentService` + `CorpusCatalogSeeder`).
- **Pipeline RAG complet avec Spring AI + ChromaDB** :
  - Extraction page par page (`PagePdfDocumentReader` / Apache PDFBox), détection des PDF scannés, nettoyage conservant les spécifications (`5W-30`, `32 psi`, `WARNING`).
  - Découpage avec chevauchement (*overlap*) et métadonnées complètes (`vehicleId`, `brand`, `model`, `year`, `documentId`, `pageNumber`, `section`, `language`).
  - Déduplication par empreinte **SHA-256** et UUID déterministe.
- **Isolation stricte entre véhicules et années** : Filtrage composite sur `(vehicleId AND brand AND model AND year)` dans ChromaDB.
- **Anti-hallucination & Citations vérifiables** : Seuil de similarité (`0.45`), refus explicite (`grounded = false`) sans appel LLM lorsque l'information est absente, et affichage des pages sources exactes dans l'app mobile.
- **Sécurité logicielle et automobile** : Aucune clé API dans le mobile, blocage des injections de prompt, et bandeau rouge d'alerte sécurité sur les voyants critiques.

---

## Démarrage rapide

### 1. Lancer PostgreSQL et ChromaDB (Docker)
```powershell
Copy-Item .env.example .env
docker compose up -d postgres chromadb
```
*(Si vous utilisez Ollama en local 100 % gratuit : lancez `ollama pull llama3.2` et `ollama pull nomic-embed-text`.)*

### 2. Lancer les tests et démarrer le Backend (Java 21)
```powershell
cd backend
mvn test
mvn spring-boot:run
```
- Swagger UI : `http://localhost:8080/swagger-ui.html`
- Ingestion du corpus officiel dans ChromaDB :
```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/manuals/ingest"
```

### 3. Tester et démarrer l'Application Mobile (Expo)
```powershell
cd mobile
npm install
npm run typecheck
npm test
npx expo start
```

---

## Avertissement juridique et sécurité
- **Droits d'auteur** : Les manuels PDF appartiennent exclusivement à leurs constructeurs respectifs (Ford, Nissan, Mazda, Hyundai). Ils sont utilisés dans un cadre **strictement académique et non commercial** et exclus de Git via `.gitignore`.
- **Sécurité automobile** : Cet assistant facilite la consultation du manuel constructeur et **ne remplace jamais** le diagnostic d'un professionnel qualifié.
