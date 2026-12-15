# Rapport d'Évaluation RAGAS — Car User Manual Assistant

- **Date (UTC)** : 2026-12-14T21:38:46.447391+00:00
- **Backend évalué** : `http://localhost:8082/api`
- **Juge RAGAS** : `gemini/gemini-3.5-flash-lite` (embeddings : `ollama/nomic-embed-text`)
- **Questions évaluées** : 20 / 20

## 1. Scores globaux RAGAS

| Métrique RAGAS | Score obtenu | Interprétation |
| :--- | :---: | :--- |
| **Faithfulness** | **69.5%** | Niveau Modéré (à optimiser) : mesure si chaque affirmation de la réponse est strictement soutenue par les passages du manuel récupérés. |
| **Answer Relevancy** | **92.2%** | Niveau Solide : mesure l'adéquation directe entre la question posée et la réponse générée par le LLM. |
| **Context Precision** | **72.1%** | Niveau Modéré (à optimiser) : évalue la proportion et le rang des passages véritablement pertinents dans le Top-K ChromaDB. |
| **Context Recall** | **90.0%** | Niveau Solide : vérifie si l'ensemble des faits clés de la référence ont bien été retrouvés dans ChromaDB. |
| **Score Global Pondéré** | **79.8%** | `0.30×Faithfulness + 0.25×ContextRecall + 0.25×ContextPrecision + 0.20×AnswerRelevancy` |

## 2. Performance par niveau de complexité

| Difficulté | Nb Q | Faithfulness | Answer Rel. | Context Prec. | Context Rec. | Score Global |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| simple | 7 | 79.5% | 95.4% | 76.2% | 100.0% | 87.0% |
| complex | 7 | 59.1% | 91.8% | 79.8% | 78.6% | 75.7% |
| multi_info | 6 | 69.8% | 88.9% | 58.3% | 91.7% | 76.2% |

## 3. Points faibles & Recommandations

- **[MEDIUM] Faithfulness** : Score de fidélité à 69.5% : certaines formulations dépassent ou résument approximativement les extraits récupérés. *Recommandation :* Renforcer les contraintes anti-extrapolation dans le prompt système, maintenir une température ≤ 0.1 ou passer à un modèle générateur plus grand.
- **[MEDIUM] Context Precision** : Précision documentaire à 72.1% : des passages peu utiles remontent dans les premiers rangs. *Recommandation :* Ajouter un reranker cross-encoder après ChromaDB, nettoyer les en-têtes/pieds de page répétitifs lors de l'extraction PDF et ajuster RAG_SIMILARITY_THRESHOLD.
- **[HIGH] Question RAGAS-12 (complex)** : Moyenne basse (35.4%) sur : « What are the coverage tiers of the Federal Emission Warranty provided by Hyundai, and how do they compare to the federal government's minimum requirement? ». *Recommandation :* Vérifier les pages attendues vs les passages réellement récupérés par ChromaDB et inspecter le découpage des tableaux/sections.
- **[MEDIUM] Question RAGAS-05 (simple)** : Moyenne basse (61.1%) sur : « What is the warranty coverage period for Paint and for Adjustments on a 2022 Hyundai vehicle? ». *Recommandation :* Vérifier les pages attendues vs les passages réellement récupérés par ChromaDB et inspecter le découpage des tableaux/sections.
- **[MEDIUM] Question RAGAS-17 (multi_info)** : Moyenne basse (63.8%) sur : « What are the escalation steps if a customer is unsatisfied with dealership service, what is Hyundai Customer Care's mailing address and email, and what phone number initiates BBB AUTO LINE arbitration? ». *Recommandation :* Vérifier les pages attendues vs les passages réellement récupérés par ChromaDB et inspecter le découpage des tableaux/sections.

## 4. Résultats détaillés question par question

| ID | Diff. | Pages (récup./att.) | Faithfulness | Answer Rel. | Context Prec. | Context Rec. | Latence |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| RAGAS-01 | simple | 7,8,10 / 7 | 83.3% | 94.1% | 100.0% | 100.0% | 181030 ms |
| RAGAS-02 | simple | 7,9,8 / 7 | 80.0% | 98.5% | 100.0% | 100.0% | 98133 ms |
| RAGAS-03 | simple | 19,20,27 / 18,21 | 100.0% | 89.7% | 33.3% | 100.0% | 96462 ms |
| RAGAS-04 | simple | 21,25,48 / 18,21 | 100.0% | 97.1% | 100.0% | 100.0% | 96853 ms |
| RAGAS-05 | simple | 29,48,21 / 18 | 50.0% | 94.3% | 0.0% | 100.0% | 150210 ms |
| RAGAS-06 | simple | 22,18,19 / 18,22 | 83.3% | 94.3% | 100.0% | 100.0% | 117225 ms |
| RAGAS-07 | simple | 48,49,16 / 48 | 60.0% | 100.0% | 100.0% | 100.0% | 93658 ms |
| RAGAS-08 | complex | 27,28,19 / 18,27,28 | 50.0% | 91.9% | 100.0% | 100.0% | 128366 ms |
| RAGAS-09 | complex | 29,30,19 / 18,29,30 | 60.0% | 93.0% | 100.0% | 100.0% | 76846 ms |
| RAGAS-10 | complex | 26,25 / 18,25,26 | 100.0% | 86.9% | 58.3% | 100.0% | 124855 ms |
| RAGAS-11 | complex | 23,19,50 / 23 | 100.0% | 92.8% | 100.0% | 100.0% | 121568 ms |
| RAGAS-12 | complex | 32,42,33 / 18,32,34,35 | 45.5% | 96.3% | 0.0% | 0.0% | 92778 ms |
| RAGAS-13 | complex | 46,47,40 / 40,46 | 25.0% | 87.5% | 100.0% | 100.0% | 118427 ms |
| RAGAS-14 | complex | 15,14,16 / 15 | 33.3% | 94.1% | 100.0% | 50.0% | 80059 ms |
| RAGAS-15 | multi_info | 8,9,26 / 8,9 | 75.0% | 88.4% | 100.0% | 100.0% | 83369 ms |
| RAGAS-16 | multi_info | 24,16,17 / 24 | 66.7% | 90.5% | 100.0% | 100.0% | 54564 ms |
| RAGAS-17 | multi_info | 11,14,10 / 10,11,39 | 66.7% | 88.4% | 0.0% | 100.0% | 115890 ms |
| RAGAS-18 | multi_info | 38,17,37 / 17,22,37,38 | 88.9% | 84.4% | 0.0% | 100.0% | 165725 ms |
| RAGAS-19 | multi_info | 19,18,49 / 18 | 81.8% | 91.2% | 50.0% | 100.0% | 112092 ms |
| RAGAS-20 | multi_info | 31,48,26 / 26,48,49 | 40.0% | 90.6% | 100.0% | 50.0% | 104912 ms |
