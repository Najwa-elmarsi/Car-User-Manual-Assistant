# Couche d'Évaluation RAG avec RAGAS

Ce module Python indépendant (`evaluation/`) évalue la qualité et la fiabilité du pipeline RAG Spring Boot / Spring AI / ChromaDB à l'aide du framework officiel **RAGAS (`ragas==0.2.15`)**, sans dupliquer le pipeline RAG et sans perturber le fonctionnement normal du chatbot.

## Métriques RAGAS calculées

| Métrique | Classe RAGAS 0.2 | Rôle dans Car User Manual Assistant | Poids global |
| :--- | :--- | :--- | :---: |
| **Faithfulness** | `Faithfulness` | Vérifie que chaque affirmation de la réponse générée est strictement déduite des extraits officiels récupérés (détection des hallucinations). | 30 % |
| **Context Recall** | `LLMContextRecall` | Mesure si tous les faits essentiels de la réponse de référence ont bien été retrouvés par ChromaDB. | 25 % |
| **Context Precision** | `LLMContextPrecisionWithReference` | Évalue la pertinence et le classement (rang) des passages documentaires récupérés dans le Top-K. | 25 % |
| **Answer Relevancy** | `ResponseRelevancy` | Évalue si la réponse générée répond directement et sans digression à la question de l'utilisateur. | 20 % |

## Exécution en ligne de commande

1. Démarrer le backend Spring Boot (PostgreSQL + ChromaDB + Ollama).
2. Exécuter l'évaluateur RAGAS avec l'environnement virtuel `.venv` :

```powershell
# Évaluation locale avec Ollama + publication automatique dans PostgreSQL et le Dashboard
.\evaluation\.venv\Scripts\python.exe .\evaluation\ragas_evaluator.py `
  --backend-url http://localhost:8080/api `
  --publish-to-backend

# Optionnel : limiter à N questions ou utiliser Gemini / OpenAI comme juge RAGAS
.\evaluation\.venv\Scripts\python.exe .\evaluation\ragas_evaluator.py `
  --backend-url http://localhost:8080/api `
  --judge-provider gemini `
  --max-samples 5 `
  --publish-to-backend
```

3. Consulter les résultats :
   - **Dashboard Web Spring Boot** : `http://localhost:8080/evaluation-dashboard.html`
   - **API REST** : `GET /api/evaluation/runs/latest` et `GET /api/evaluation/runs`
   - **Rapports fichiers** : `evaluation/reports/ragas_report_latest.md` et `evaluation/reports/ragas_report_latest.json`
