# Phase 5 — Référence complète de l'API REST

- **Base URL locale :** `http://localhost:8080/api`
- **Documentation interactive Swagger UI :** `http://localhost:8080/swagger-ui.html`
- **Spécification OpenAPI JSON :** `http://localhost:8080/v3/api-docs`

---

## 1. Véhicules (`/api/vehicles`)

### `GET /api/vehicles`
- **Description :** Retourne la liste complète des véhicules du catalogue officiel pré-chargé.
- **Codes HTTP :** `200 OK`
- **Réponse JSON (exemple) :**
```json
[
  {
    "id": 1,
    "brand": "Ford",
    "model": "Escape",
    "year": 2022,
    "fuelType": "Gasoline / Hybrid / Plug-In Hybrid",
    "description": "Compact SUV - Official Ford North America Owner's Manual (English & French editions)",
    "totalManuals": 2,
    "indexedManuals": 2,
    "availableLanguages": ["en", "fr"]
  }
]
```

### `GET /api/vehicles/{id}`
- **Description :** Détails d'un véhicule précis.
- **Paramètres :** `id` (path, Long)
- **Codes HTTP :** `200 OK`, `404 Not Found`

### `POST /api/vehicles` *(Administration)*
- **Description :** Ajoute un nouveau véhicule au catalogue.
- **Requête JSON :**
```json
{
  "brand": "Toyota",
  "model": "Corolla",
  "year": 2023,
  "fuelType": "Gasoline / Hybrid",
  "description": "Compact Sedan"
}
```
- **Codes HTTP :** `201 Created`, `400 Bad Request` (validation ou doublon)

---

## 2. Manuels officiels & Ingestion Corpus (`/api/manuals`)

> **Note d'architecture :** Les utilisateurs mobiles ne téléversent pas de PDF. Les manuels officiels sont stockés dans `data/manuals/` et ingérés côté backend.

### `GET /api/manuals`
- **Description :** Liste tous les manuels officiels enregistrés avec leur statut (`PENDING`, `INDEXING`, `INDEXED`, `FAILED`), nombre de pages et nombre de chunks.
- **Codes HTTP :** `200 OK`

### `GET /api/manuals/vehicle/{vehicleId}`
- **Description :** Liste tous les manuels officiels associés au véhicule `vehicleId`.
- **Codes HTTP :** `200 OK`

### `POST /api/manuals/ingest?forceReindex=false` *(Administration)*
- **Description :** Lance le pipeline d'ingestion (validation `%PDF-`, SHA-256, extraction PDFBox, nettoyage, chunking, embeddings, stockage ChromaDB) pour tous les manuels du dossier `data/manuals/`.
- **Codes HTTP :** `200 OK`, `422 Unprocessable Entity` (PDF corrompu ou scanné sans OCR)
- **Réponse JSON (exemple) :**
```json
[
  {
    "manualId": 1,
    "fileName": "ford_escape_2022_owners_manual_en.pdf",
    "vehicleDisplayName": "Ford Escape (2022)",
    "status": "INDEXED",
    "pageCount": 494,
    "chunkCount": 912,
    "skippedAlreadyIndexed": false,
    "message": "Indexed successfully into ChromaDB."
  }
]
```

### `POST /api/manuals/{manualId}/ingest?forceReindex=false` *(Administration)*
- **Description :** Ingère ou réindexe un seul manuel dans ChromaDB.
- **Codes HTTP :** `200 OK`, `404 Not Found`, `422 Unprocessable Entity`

### `DELETE /api/manuals/{manualId}/index` *(Administration)*
- **Description :** Supprime les vecteurs de ce manuel dans ChromaDB et repasse son statut à `PENDING`.
- **Codes HTTP :** `204 No Content`, `404 Not Found`

---

## 3. Chat Assistant RAG (`/api/chat`)

### `POST /api/chat/ask`
- **Description :** Pose une question en langage naturel sur le véhicule sélectionné et renvoie une réponse ancrée dans son manuel officiel avec citations exactes.
- **Requête JSON :**
```json
{
  "vehicleId": 1,
  "conversationId": null,
  "question": "When should I change the engine oil?"
}
```
- **Réponse JSON (`200 OK`) :**
```json
{
  "conversationId": 1,
  "messageId": 2,
  "vehicleId": 1,
  "vehicleDisplayName": "Ford Escape (2022)",
  "question": "When should I change the engine oil?",
  "answer": "According to the Intelligent Oil-Life Monitor system in the 2022 Ford Escape Owner's Manual, change the engine oil and filter when the message appears in the information display, or at least once a year / 10,000 miles [Source: 2022 Ford Escape Owner's Manual (EN), Page 412].",
  "grounded": true,
  "safetyWarning": null,
  "sources": [
    {
      "documentId": 1,
      "manualTitle": "2022 Ford Escape Owner's Manual (EN)",
      "fileName": "ford_escape_2022_owners_manual_en.pdf",
      "pageNumber": 412,
      "section": "Scheduled Maintenance",
      "language": "en",
      "similarityScore": 0.87,
      "excerpt": "Your vehicle is equipped with an Intelligent Oil-Life Monitor..."
    }
  ],
  "latencyMs": 1450,
  "timestamp": "2026-12-08T18:00:00Z"
}
```
- **Codes HTTP :** `200 OK`, `400 Bad Request` (question vide ou prompt injection détectée), `404 Not Found` (véhicule ou conversation introuvable)

---

## 4. Historique des conversations (`/api/conversations`)

- `GET /api/conversations` — Liste toutes les conversations (triées par date décroissante).
- `GET /api/conversations/vehicle/{vehicleId}` — Liste les conversations d'un véhicule précis.
- `GET /api/conversations/{id}/messages` — Retourne tous les messages et leurs `sources[]`.
- `DELETE /api/conversations/{id}` — Supprime une conversation (`204 No Content`).

---

## 5. Format standard des erreurs (`ApiErrorResponse`)
Toutes les erreurs sont normalisées par `GlobalExceptionHandler` :
```json
{
  "timestamp": "2026-12-08T18:05:12Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/chat/ask",
  "details": ["question: question is required"]
}
```
