# Phase 4 — Conception détaillée de l'architecture RAG

Le système **RAG (Retrieval-Augmented Generation)** du projet **Car User Manual Assistant** repose sur **Spring AI 1.1.2** et **ChromaDB**, et se divise en **deux pipelines strictement séparés**.

---

## 1. Document Ingestion Pipeline (Hors ligne / Administration)

Implémenté dans `DocumentService.java`, `PdfTextCleaner.java` et `VectorStoreService.java`.

```text
[PDF officiel dans data/manuals/]
   │ 1. Validation sécurité (existence, taille <= 50 Mo, signature "%PDF-", anti path-traversal)
   │ 2. Empreinte SHA-256 -> déduplication (évite toute double indexation)
   │ 3. Extraction page par page via Spring AI PagePdfDocumentReader (Apache PDFBox)
   │ 4. Détection PDF scannés (rejet si moyenne < 30 caractères/page -> SCANNED_PDF_NOT_SUPPORTED)
   │ 5. Nettoyage intelligent (PdfTextCleaner) : supprime contrôles/césures sans perdre "5W-30", "32 psi", "WARNING"
   │ 6. Découpage en chunks avec chevauchement (overlap) et détection de section
   │ 7. Enrichissement métadonnées : vehicleId, brand, model, year, documentId, documentType, manualTitle, fileName, pageNumber, section, language
   │ 8. Génération des embeddings (EmbeddingModel) + écriture par lots de 50 dans ChromaDB
   ▼
[ChromaDB Collection: car_manuals_collection] + [Mise à jour statut INDEXED dans PostgreSQL]
```

### Notions clés expliquées simplement
- **Chunk (segment)** : Un manuel fait 500 pages ; on ne peut pas l'envoyer entier au LLM. On découpe chaque page en morceaux cohérents (~600 tokens ≈ 2400 caractères max) en coupant de préférence en fin de paragraphe ou de phrase.
- **Overlap (chevauchement = 120 caractères)** : La fin d'un chunk est recopiée au début du chunk suivant. Cela évite qu'une consigne importante (ex. un intervalle de vidange dans un tableau) ne soit coupée en deux et perdue.
- **Embedding** : Un vecteur numérique (ex. 768 ou 1536 nombres) qui capture le **sens sémantique** d'un texte. Ainsi, *"engine oil interval"* et *"when to replace motor oil"* sont mathématiquement proches même avec des mots différents.
- **Conservation des numéros de page** : `PagePdfDocumentReader` extrait 1 objet `Document` par page avec `page_number`. Lors du découpage dans `buildChunksWithMetadata`, chaque chunk enfant hérite explicitement du `pageNumber` exact de sa page parente.
- **Évitement des doublons** : Double protection :
  1. Contrôle d'empreinte **SHA-256** en base PostgreSQL (un fichier déjà indexé est ignoré si `forceReindex=false`).
  2. Identifiant UUID déterministe par chunk (`UUID.nameUUIDFromBytes(manualId:pX:cY)`) pour garantir l'idempotence dans ChromaDB.

---

## 2. Retrieval & Generation Pipeline (Temps réel — Chat utilisateur)

Implémenté dans `RagService.java`, `VectorStoreService.java` et `SafetyGuardService.java`.

```text
[Question utilisateur + vehicleId]
   │ 1. Validation & assainissement + détection Prompt Injection (SafetyGuardService)
   │ 2. Vérification que le véhicule existe et possède au moins 1 manuel INDEXED
   │ 3. Vectorisation de la question (EmbeddingModel)
   │ 4. Recherche de similarité dans ChromaDB (Top-K = 5, Similarity Threshold = 0.45)
   │ 5. FILTRAGE STRICT : vehicleId == X AND brand == Y AND model == Z AND year == W
   │ 6. Si 0 chunk pertinent -> Refus immédiat (grounded = false) SANS appeler le LLM !
   │ 7. Construction du PromptTemplate système strict avec les extraits + pages
   │ 8. Appel au LLM via Spring AI ChatClient (temperature = 0.1 pour fidélité maximale)
   │ 9. Détection marqueur INFORMATION_NOT_FOUND_IN_MANUAL -> bascule en refus propre
   │ 10. Ajout éventuel d'un bandeau SafetyAlert si voyant rouge / alerte critique
   │ 11. Persistance PostgreSQL + retour JSON avec sources[] (manuel, page, section, extrait, score)
   ▼
[Réponse vérifiable affichée dans l'application mobile]
```

### Paramètres & Concepts clés
- **Similarity Search** : Mesure la distance cosinus entre le vecteur de la question et les vecteurs des chunks du véhicule sélectionné.
- **Top-K (`5`)** : Nombre maximum de passages les plus proches transmis au LLM (équilibre entre exhaustivité et fenêtre de contexte).
- **Similarity Threshold (`0.45`)** : Seuil minimal de pertinence. Tout passage en dessous est ignoré ; si aucun passage ne passe, le système **refuse d'inventer** (*zero-hallucination gate*).
- **Temperature (`0.1`)** : Réduit la créativité du LLM au minimum pour privilégier des réponses factuelles et reproductibles.
- **Grounded Responses vs Hallucinations** : Une réponse *grounded* repose exclusivement sur les extraits du manuel injectés dans `<MANUAL_EXCERPTS>`. Le prompt système interdit explicitement l'utilisation des connaissances générales du modèle et impose le marqueur de secours `INFORMATION_NOT_FOUND_IN_MANUAL`.
