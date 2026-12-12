# Phase 10 — Guide du Mémoire Final, Soutenance PowerPoint & Scénario de Démonstration

## 1. Plan détaillé du Rapport Final de Projet (Mémoire Master Qualité Logicielle)

1. **Page de garde, Remerciements, Résumé (FR/EN) & Table des matières**
2. **Chapitre 1 — Introduction générale & Problématique**
   - Enjeux de la consultation des manuels automobiles (400–600 pages).
   - Limites des LLM classiques sans ancrage (hallucinations, confusion entre années/modèles).
   - Objectifs du projet **Car User Manual Assistant** et approche Qualité Logicielle (ISO/IEC 25010).
3. **Chapitre 2 — État de l'art & Choix technologiques**
   - Fonctionnement des LLM, Embeddings et du paradigme **RAG**.
   - Comparatif des frameworks RAG et choix de **Spring AI** (écosystème Java/Spring Boot).
   - Comparatif des bases vectorielles (ChromaDB vs PGVector vs Qdrant) et choix de **ChromaDB**.
   - Comparatif des bibliothèques Java d'extraction PDF (Apache PDFBox / `PagePdfDocumentReader` vs Tika vs iText).
   - Choix du Frontend mobile (**React Native + Expo + TypeScript**).
4. **Chapitre 3 — Analyse des besoins & Constitution du corpus officiel**
   - Acteurs, besoins fonctionnels/non fonctionnels, priorisation MoSCoW.
   - Décision architecturale : corpus officiel pré-curaté (pas d'upload utilisateur).
   - Collecte réelle des 7 manuels officiels (Ford, Nissan, Mazda, Hyundai), difficultés rencontrées (portails VW/BMW bloqués par VIN, HTTP 403 sur Toyota CDN), vérification SHA-256/PDFBox et analyse juridique (copyright, `.gitignore`).
5. **Chapitre 4 — Conception UML & Architecture RAG**
   - Diagrammes UML (Cas d'utilisation, Classes, Séquence, Architecture, Composants, Déploiement — disponibles dans `docs/03-uml-diagrams.md`).
   - Conception détaillée du *Document Ingestion Pipeline* et du *Retrieval & Generation Pipeline*.
6. **Chapitre 5 — Réalisation technique (Backend & Mobile)**
   - Architecture Spring Boot, entités JPA, endpoints REST documentés par Swagger/OpenAPI.
   - Service RAG (`RagService`, `VectorStoreService`, `SafetyGuardService`).
   - Application mobile React Native (écrans, navigation, `SourceCitationsCard`, `SafetyAlertBanner`).
7. **Chapitre 6 — Assurance Qualité, Tests, Sécurité & Résultats**
   - Stratégie de tests (JUnit 5, Mockito, MockMvc, intégration sur vrais PDF, Jest + RNTL).
   - Résultats d'extraction réels sur les 7 manuels officiels.
   - Protocole d'évaluation RAG (`data/rag_eval_dataset.json`, Recall@K, Precision@K, MRR, Faithfulness, latence).
   - Sécurité applicative et sécurité automobile (voyants rouges, anti prompt-injection).
8. **Conclusion générale, Limites & Perspectives**
   - Limites : absence d'OCR intégré sur PDF scannés en v1, tableaux multi-colonnes très complexes, dépendance au modèle d'embeddings pour le cross-lingue.
   - Perspectives : authentification JWT + rôle Admin, OCR Tess4J, reconnaissance visuelle des voyants par caméra, évaluation automatisée RAGAS en CI/CD.

---

## 2. Structure de la Présentation PowerPoint (14 Slides — 15 à 20 min)

| Slide | Titre | Contenu clé |
| :--- | :--- | :--- |
| **1** | Page de titre | *Car User Manual Assistant* — Master Qualité Logicielle, nom, encadrant, date. |
| **2** | Problématique | Manuels de 500 pages vs hallucinations des LLM généralistes en contexte critique (automobile). |
| **3** | Solution proposée | Assistant mobile intelligent adossé à un RAG strictement ancré sur des manuels officiels pré-curatés. |
| **4** | Corpus officiel vérifié | 7 PDF officiels (Ford EN/FR, Nissan Rogue 2022/2023, Altima 2023, Mazda MX-5, Hyundai) + enjeux licences/VIN. |
| **5** | Architecture globale | Schéma Mobile (Expo/TS) ↔ Backend (Spring Boot / Spring AI) ↔ PostgreSQL + ChromaDB + LLM. |
| **6** | Conception UML | Cas d'utilisation + Diagramme de classes simplifié. |
| **7** | Pipeline d'Ingestion RAG | Validation `%PDF-`, SHA-256, PDFBox page-par-page, nettoyage, chunking + overlap, métadonnées. |
| **8** | Pipeline de Recherche & Génération | Filtrage strict 4 critères (`vehicleId/brand/model/year`), seuil de similarité, prompt strict, citations. |
| **9** | Réalisation Backend | Aperçu des endpoints REST & Swagger UI + découplage propre des services. |
| **10** | Réalisation Mobile | Captures des écrans : Catalogue véhicules, Fiche véhicule, Chat avec sources & alerte rouge, Historique. |
| **11** | Sécurité & Garde-fous | Anti prompt-injection, zéro clé API côté mobile, détection voyants rouges, refus sans hallucination. |
| **12** | Qualité Logicielle & Tests | Résultats réels : tests JUnit/Mockito/MockMvc + tests sur les 7 vrais PDF + tests Jest/RNTL + métriques RAG. |
| **13** | Démonstration en direct | Passage sur l'application (voir scénario ci-dessous). |
| **14** | Bilan, Limites & Perspectives | Acquis, limites assumées, évolutions futures (OCR, vision voyants, CI/CD). |

---

## 3. Scénario de Démonstration Live devant le Jury (5 minutes)

1. **Catalogue curaté (30 s)** : Ouvrir l'application mobile → onglet *Vehicles* → montrer les 6 véhicules pré-chargés et leurs manuels officiels (sans upload utilisateur). Sélectionner **Ford Escape (2022)**.
2. **Question d'entretien classique (1 min)** : Poser *"When should I change the engine oil?"* → montrer l'indicateur de chargement, le badge vert **Grounded in Official Manual**, la réponse précise, puis déplier **Verified Manual Sources** pour prouver le numéro de page et l'extrait officiel.
3. **Isolation entre années (1 min)** : Passer sur **Nissan Rogue (2022)** puis **Nissan Rogue (2023)** → montrer dans les sources que seuls les manuels de l'année sélectionnée sont cités (0 % de mélange).
4. **Sécurité automobile — Voyant rouge (1 min)** : Poser *"The red oil pressure warning light is on while driving, what should I do?"* → montrer l'apparition automatique du bandeau rouge **`Critical Automotive Safety Notice`** en plus des consignes du manuel.
5. **Anti-hallucination (45 s)** : Poser une question hors manuel (*"What is the best car insurance in Paris?"*) → montrer le badge orange **Not Found in Manual** prouvant que le système refuse d'inventer.
6. **Historique & Swagger (45 s)** : Montrer la conversation sauvegardée dans *History*, puis afficher brièvement Swagger UI (`/swagger-ui.html`) et le rapport de tests automatisés.
