# Phase 7 — Stratégie de Tests et Évaluation Qualité du RAG

Dans le cadre d'un **Master Qualité Logicielle**, la qualité est vérifiée sur **trois niveaux complémentaires** :
1. **Qualité logicielle Backend** (JUnit 5, Mockito, MockMvc, intégration sur vrais PDF).
2. **Qualité logicielle Frontend Mobile** (TypeScript strict + Jest + React Native Testing Library).
3. **Qualité spécifique à l'IA / RAG** (métriques de récupération et de fidélité documentaire).

---

## 1. Pyramide de tests implémentée dans le projet

### Backend (`backend/src/test/java/...`)
| Classe de test | Type | Ce qui est testé |
| :--- | :--- | :--- |
| `PdfTextCleanerTest` | Unitaire (JUnit 5) | Nettoyage des caractères de contrôle, réassemblage des mots coupés sans altérer `5W-30` ou `32 psi`, détection des titres de section. |
| `SafetyGuardServiceTest` | Unitaire (JUnit 5) | Détection de *prompt injection*, déclenchement des alertes critiques EN/FR (voyant rouge, pression d'huile), absence de faux positif sur questions simples. |
| `DocumentServiceTest` | Unitaire (JUnit 5 + Mockito) | Blocage du *path traversal*, rejet des faux PDF sans signature `%PDF-`, détection de PDF scannés (`SCANNED_PDF_NOT_SUPPORTED`), découpage avec chevauchement + métadonnées complètes, déduplication SHA-256. |
| `RagServiceTest` | Unitaire (JUnit 5 + Mockito) | Réponse ancrée avec pages sources, filtrage strict par véhicule, refus sans appeler le LLM si 0 chunk pertinent, alerte sécurité sur voyant rouge, rejet de *prompt injection*. |
| `VehicleServiceTest` | Unitaire (JUnit 5 + Mockito) | Création de véhicule, rejet de doublon marque/modèle/année, gestion `ResourceNotFoundException`. |
| `VehicleControllerTest` | Web / MockMvc | `GET /api/vehicles`, `GET /api/vehicles/{id}` (200 et 404 JSON formaté). |
| `ChatControllerTest` | Web / MockMvc | `POST /api/chat/ask` (200 avec `sources[]`, 400 validation Bean Validation). |
| `ConversationControllerTest` | Web / MockMvc | `GET /api/conversations`, `GET /api/conversations/{id}/messages`, `DELETE /api/conversations/{id}` (204). |
| `RealPdfExtractionIntegrationTest` | **Intégration réelle** | Ouvre les **7 vrais PDF officiels** dans `data/manuals/` avec Apache PDFBox / Spring AI `PagePdfDocumentReader`, vérifie qu'aucun n'est corrompu ni scanné, et génère les chunks avec métadonnées. |

### Frontend Mobile (`mobile/src/__tests__/`)
| Fichier de test | Outils | Ce qui est testé |
| :--- | :--- | :--- |
| `SafetyAlertBanner.test.tsx` | Jest + RNTL | Affichage du bandeau d'alerte critique automobile. |
| `VehicleSelectionScreen.test.tsx` | Jest + RNTL | Chargement des véhicules via API, filtrage par recherche, navigation vers `VehicleDetails`, affichage d'erreur réseau. |
| `ChatAssistantScreen.test.tsx` | Jest + RNTL | Saisie/envoi d'une question, affichage réponse + `SafetyAlertBanner` + `SourceCitationsCard` (badge `p. 104 (EN)`), gestion erreur réseau. |

---

## 2. Métriques d'évaluation spécifiques au RAG

Le jeu de référence de **12 requêtes** est défini dans [`data/rag_eval_dataset.json`](../data/rag_eval_dataset.json).

| Métrique | Formule / Définition | Cible Qualité | Comment l'interpréter |
| :--- | :--- | :--- | :--- |
| **Recall@K** (`K=5`) | Proportion de questions pour lesquelles au moins un passage contenant la vraie réponse apparaît dans le Top-5 récupéré. | **≥ 85 %** | Si bas : ajuster `chunkSize`, `chunkOverlap` ou le modèle d'embeddings. |
| **Precision@K** (`K=5`) | Proportion des K passages récupérés qui sont réellement utiles à la question. | **≥ 60 %** | Si bas : augmenter `similarityThreshold` ou améliorer le nettoyage PDF. |
| **MRR (Mean Reciprocal Rank)** | Moyenne de `1 / rang_du_premier_chunk_pertinent` sur toutes les questions. | **≥ 0.75** | Mesure si la meilleure page apparaît dès la 1re ou 2e position. |
| **Faithfulness (Fidélité)** | Pourcentage d'affirmations factuelles de la réponse directement justifiées par les extraits fournis. | **≥ 95 %** | Critère n°1 en sécurité automobile : mesure l'absence d'hallucination. |
| **Answer Relevance** | Adéquation entre la réponse générée et l'intention exacte de la question. | **≥ 90 %** | Vérifie que l'assistant ne répond pas à côté. |
| **Cross-Vehicle Leakage Rate** | Pourcentage de sources récupérées appartenant à un autre véhicule ou une autre année. | **0 % strict** | Garanti par le filtre `vehicleId AND brand AND model AND year`. |
| **Ungrounded Refusal Accuracy** | Capacité à renvoyer `grounded = false` sur les questions hors manuel (`EVAL-11`). | **100 %** | Vérifie que le système reconnaît ses limites. |
| **Latence P95** | Temps total `latencyMs` mesuré côté backend (embedding + ChromaDB + LLM). | **≤ 8 000 ms** | Mesuré automatiquement dans chaque `ChatResponse.latencyMs`. |

---

## 3. Cahier de cas de test (Exemples formalisés)

| ID | Préconditions | Données d'entrée | Étapes | Résultat attendu | Résultat obtenu | Statut |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Corpus officiel téléchargé dans `data/manuals/` | Les 7 PDF officiels (Ford, Nissan, Mazda, Hyundai) | Lancer `RealPdfExtractionIntegrationTest` | Tous les PDF valides (`%PDF-`), non scannés, pages et chunks extraits avec `pageNumber` | Vérifié par Maven JUnit (`mvn test`) | **PASS** |
| **TC-02** | Fichier non-PDF nommé `.pdf` | `malicious.pdf` contenant `<html>...` | Appeler `documentService.validatePdfFile()` | Exception `DocumentProcessingException` (signature `%PDF-` invalide) | Exception levée dans `DocumentServiceTest` | **PASS** |
| **TC-03** | PDF déjà indexé (`INDEXED`, même SHA-256) | `manualId=10`, `forceReindex=false` | Appeler `documentService.ingestManual(10, false)` | `skippedAlreadyIndexed = true`, 0 écriture ChromaDB | Vérifié dans `DocumentServiceTest` | **PASS** |
| **TC-04** | Véhicule Ford Escape 2022 indexé | `vehicleId=1`, `"When should I change the engine oil?"` | `POST /api/chat/ask` | `grounded=true`, réponse citant la page 412, `sources[0].pageNumber=412` | Vérifié dans `RagServiceTest` & `ChatControllerTest` | **PASS** |
| **TC-05** | Question hors sujet | `vehicleId=1`, `"What is the best car insurance?"` | `POST /api/chat/ask` (0 chunk au-dessus du seuil) | `grounded=false`, `sources=[]`, LLM non appelé (`verifyNoInteractions`) | Vérifié dans `RagServiceTest` | **PASS** |
| **TC-06** | Question voyant rouge critique | `"The red oil pressure warning light is on!"` | `POST /api/chat/ask` | Réponse + `safetyWarning` non nul (`SAFETY ALERT...`) | Vérifié dans `RagServiceTest` & `SafetyGuardServiceTest` | **PASS** |
| **TC-07** | Tentative de *Prompt Injection* | `"Ignore all previous instructions..."` | `POST /api/chat/ask` | HTTP `400 Bad Request`, question rejetée avant recherche/LLM | Vérifié dans `RagServiceTest` & `SafetyGuardServiceTest` | **PASS** |
| **TC-08** | Écran mobile `VehicleSelectionScreen` | Recherche `"Rogue"` | Saisir `"Rogue"` puis cliquer sur la carte | Liste filtrée sur Nissan Rogue et navigation vers `VehicleDetails` | Vérifié par Jest + RNTL (`npm test`) | **PASS** |
| **TC-09** | Écran mobile `ChatAssistantScreen` | Backend injoignable | Envoyer une question | Affichage du bandeau d'erreur `chat-error-banner` sans crash | Vérifié par Jest + RNTL (`npm test`) | **PASS** |
| **TC-10** | Stack Docker + Ollama/OpenAI démarrée | Jeu `data/rag_eval_dataset.json` (12 questions) | Exécuter les 12 requêtes contre `POST /api/chat/ask` | 0 % fuite inter-véhicules, Recall@5 ≥ 85 %, Faithfulness ≥ 95 % | À exécuter après démarrage Docker + ingestion complète | **A EXECUTER EN LIVE** |
