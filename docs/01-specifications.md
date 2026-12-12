# Phase 1 — Spécifications Fonctionnelles et Non Fonctionnelles

## 1. Présentation générale
**Car User Manual Assistant** est une application mobile intelligente (React Native / Expo / TypeScript) adossée à un backend Java / Spring Boot / Spring AI et à une base vectorielle **ChromaDB**. Elle permet aux conducteurs de sélectionner leur véhicule dans un **catalogue officiel pré-chargé** et de poser des questions en langage naturel sur la maintenance, les liquides, la pression des pneus et les voyants du tableau de bord, tout en obtenant des réponses **strictement sourcées (manuel + numéro de page)**.

> **Choix produit majeur validé :** L'utilisateur final **n'importe pas** son propre manuel PDF. Le corpus documentaire officiel est constitué, vérifié, stocké dans `data/manuals/` et indexé côté backend (`DocumentService` + `CorpusCatalogSeeder`). Cela garantit la fiabilité juridique et technique des sources.

## 2. Contexte et problématique
Les manuels constructeurs dépassent souvent 400 à 600 pages. La recherche manuelle est lente, tandis qu'un LLM généraliste sans ancrage documentaire risque d'halluciner des valeurs mécaniques ou de mélanger des modèles/années différents.

**Problématique :** *Comment fournir sur mobile des réponses précises, traçables et sécurisées sur l'entretien et les alertes d'un véhicule précis, exclusivement à partir de son manuel officiel, sans mélange entre modèles/années et sans hallucination ?*

## 3. Acteurs
- **Utilisateur (Conducteur)** : Consulte le catalogue des véhicules, sélectionne son véhicule, consulte les manuels associés, pose des questions à l'assistant, vérifie les citations de pages et consulte son historique.
- **Administrateur / Pipeline Corpus** : Enrichit le dossier `data/manuals/` et `corpus-catalog.json`, déclenche l'ingestion/réindexation dans ChromaDB via les endpoints d'administration (`POST /api/manuals/ingest`).
- **Services externes d'IA (Ollama ou OpenAI)** : Calculent les embeddings vectoriels et génèrent la réponse textuelle à partir du contexte récupéré.

## 4. Besoins fonctionnels (BF)
| ID | Besoin | Priorité |
| :--- | :--- | :--- |
| **BF-01** | Lister et filtrer les véhicules du catalogue officiel (marque, modèle, année, langues disponibles, état d'indexation) | **Must-have (MVP)** |
| **BF-02** | Consulter la fiche détaillée d'un véhicule et la liste de ses manuels officiels pré-chargés | **Must-have (MVP)** |
| **BF-03** | Ingérer automatiquement les PDF officiels depuis `data/manuals/` (validation `%PDF-`, SHA-256, détection de PDF scannés, nettoyage, découpage avec chevauchement, métadonnées, stockage ChromaDB) | **Must-have (MVP)** |
| **BF-04** | Poser une question en langage naturel sur le véhicule sélectionné et obtenir une réponse RAG **strictement filtrée** sur ce véhicule | **Must-have (MVP)** |
| **BF-05** | Afficher pour chaque réponse les **sources vérifiables** (nom du manuel, section, numéro de page, extrait, score de similarité) | **Must-have (MVP)** |
| **BF-06** | Détecter l'absence d'information pertinente et refuser d'inventer une recommandation (`grounded = false`) | **Must-have (MVP)** |
| **BF-07** | Détecter les alertes critiques (voyants rouges, freins, pression d'huile, surchauffe) et afficher un bandeau d'alerte sécurité | **Must-have (MVP)** |
| **BF-08** | Sauvegarder et consulter l'historique des conversations dans PostgreSQL (et supprimer une conversation) | **Must-have (MVP)** |
| **BF-09** | Authentification utilisateur (JWT) et rôle Admin séparé | **Could-have (Post-MVP)** |
| **BF-10** | OCR automatique (Tesseract/Tess4J) pour PDF scannés | **Could-have (Post-MVP)** |

## 5. Besoins non fonctionnels (Norme ISO/IEC 25010)
- **Fiabilité & Fidélité IA** : 0 % de fuite inter-véhicules grâce au filtre composite `(vehicleId AND brand AND model AND year)` dans ChromaDB. Refus systématique si aucun chunk ne franchit `similarityThreshold`.
- **Sécurité** : Zéro clé API dans l'application mobile ; protection contre *path traversal*, fichiers non-PDF, et *prompt injection*.
- **Maintenabilité** : Architecture en couches Spring Boot (`controller`, `service`, `repository`, `entity`, `dto`, `config`, `exception`), TypeScript strict (`tsc --noEmit`), Swagger/OpenAPI.
- **Testabilité** : Tests unitaires (JUnit 5, Mockito), tests contrôleurs (MockMvc), test d'intégration sur les vrais PDF officiels, tests mobiles (Jest + React Native Testing Library) et métriques RAG (*Recall@K, Precision@K, MRR, Faithfulness*).
- **Portabilité** : Infrastructure conteneurisée via `docker-compose.yml` (PostgreSQL 16 + ChromaDB + Ollama optionnel).
