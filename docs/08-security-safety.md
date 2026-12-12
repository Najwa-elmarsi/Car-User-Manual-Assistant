# Phase 8 — Sécurité Logicielle et Sécurité Automobile

## 1. Analyse des risques techniques & protections implémentées

| Risque identifié | Impact | Protection implémentée dans le code |
| :--- | :--- | :--- |
| **Upload de fichiers malveillants par des utilisateurs** | Exécution de code, contenu frauduleux ou illégal dans le RAG | **Éliminé par conception** : aucun upload utilisateur côté mobile. Seuls les manuels officiels pré-vérifiés dans `data/manuals/` sont ingérés côté backend. |
| **PDF corrompus ou faux fichiers `.pdf`** | Crash du parseur ou déni de service | `DocumentService.validatePdfFile()` vérifie l'existence, la taille maximale (`50 Mo`), et les 5 *magic bytes* `%PDF-`. `extractPages()` capture toute corruption ou chiffrement en `DocumentProcessingException` (HTTP 422). |
| **Traversée de répertoire (*Path Traversal*)** | Lecture arbitraire de fichiers sur le serveur | `DocumentService.resolvePdfPath()` normalise le chemin et vérifie `resolved.startsWith(base)`. Testé par `DocumentServiceTest`. |
| **Injection de prompt (*Prompt Injection*)** | Détournement du LLM pour ignorer les règles de sécurité ou révéler le prompt système | Double défense : (1) `SafetyGuardService.containsPromptInjection()` bloque les schémas d'attaque avant même la recherche ; (2) le `SYSTEM_PROMPT_TEMPLATE` encadre le contexte dans `<MANUAL_EXCERPTS>` et interdit d'obéir aux instructions contenues dans les données. |
| **Exposition des clés API IA** | Vol de crédits / fuite de secrets | **Zéro clé API dans `mobile/`**. Toutes les clés (`OPENAI_API_KEY`) vivent uniquement dans les variables d'environnement côté backend (`.env` ignoré par `.gitignore`). |
| **Mauvais filtrage des véhicules (Fuite inter-modèles)** | Mélange d'une recommandation de Rogue 2022 avec un Rogue 2023 ou un Ford Escape | `VectorStoreService.buildStrictVehicleFilter()` impose un filtre composite `AND` sur **4 champs** : `vehicleId`, `brand`, `model`, `year`. `ConversationService` interdit aussi de réutiliser un `conversationId` d'un autre véhicule. |
| **Réponses inventées par le LLM (Hallucinations)** | Recommandation mécanique dangereuse ou fausse | Triple garde-fou : (1) `similarityThreshold = 0.45` coupe le flux **avant** le LLM si 0 chunk pertinent ; (2) `temperature = 0.1` ; (3) marqueur obligatoire `INFORMATION_NOT_FOUND_IN_MANUAL` si les extraits sont insuffisants. |
| **Droits d'auteur sur les manuels officiels** | Violation de copyright en cas de redistribution publique | `*.pdf` et `data/manuals/**/*.pdf` sont exclus dans `.gitignore`. Seuls les liens officiels constructeurs et le catalogue JSON sont versionnés. |

---

## 2. Règles de sécurité automobile appliquées

1. **Ne jamais inventer une recommandation mécanique** : si le manuel ne répond pas, l'assistant renvoie `grounded = false` et invite à consulter un professionnel agréé.
2. **Ne jamais présenter une réponse incertaine comme une certitude** : chaque réponse vérifiée affiche ses **sources exactes** (`SourceCitationsCard` avec titre du manuel, numéro de page et extrait textuel) pour permettre un contrôle immédiat par le conducteur.
3. **Priorité absolue aux alertes critiques (voyants rouges)** : `SafetyGuardService` détecte les mots-clés critiques (voyant rouge, pression d'huile, freins, surchauffe, airbag/SRS, fuite carburant, fumée) en anglais et en français, et affiche un bandeau rouge **`SafetyAlertBanner`** orientant vers les consignes d'arrêt immédiat et d'assistance.
4. **Clause de non-substitution** : rappel visible dans `HomeScreen`, `SettingsScreen` et les bandeaux d'alerte précisant que l'application ne remplace jamais le diagnostic d'un mécanicien qualifié.
