# Phase 9 — Guide de Déploiement et d'Exécution Complète

## 1. Prérequis système
- **Java 21 (JDK 21)** — déjà présent sur cette machine (`C:\Program Files\Java\jdk-21_windows-x64_bin\jdk-21.0.9`)
- **Apache Maven 3.9+** — déjà présent (`mvn -version`)
- **Node.js 20+ / npm** — déjà présent (`v24.15.0`)
- **Docker Desktop** (pour PostgreSQL 16 + ChromaDB + optionnellement Ollama) — à installer depuis `https://www.docker.com/products/docker-desktop/` si non encore installé sur Windows.
- **Fournisseur IA au choix :**
  - **Option A — 100 % gratuit en local (Ollama)** : installer Ollama (`https://ollama.com`) ou activer le profil Docker `--profile ollama`, puis télécharger les modèles :
    ```powershell
    ollama pull llama3.2
    ollama pull nomic-embed-text
    ```
  - **Option B — OpenAI API** : définir `AI_PROVIDER=openai` et `OPENAI_API_KEY=sk-...` dans `.env`.

---

## 2. Démarrage de l'infrastructure (PostgreSQL + ChromaDB)

Depuis la racine `C:\Users\najwa\car-user-manual-assistant` :
```powershell
Copy-Item .env.example .env
docker compose up -d postgres chromadb
```
*(Ou avec Ollama en conteneur : `docker compose --profile ollama up -d postgres chromadb ollama`)*

Vérification rapide :
- ChromaDB : `http://localhost:8000/api/v2/heartbeat`
- PostgreSQL : port `5432`, base `car_manual_db`

> **Note technique importante (Spring AI 1.1.2 ↔ ChromaDB) :** `docker-compose.yml` épingle `chromadb/chroma:1.0.15` (API v2), aligné avec Spring AI 1.1.2.

---

## 3. Lancement du Backend Spring Boot (Java 21)

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21_windows-x64_bin\jdk-21.0.9"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
Set-Location "C:\Users\najwa\car-user-manual-assistant\backend"
mvn spring-boot:run
```

- Swagger UI disponible sur : `http://localhost:8080/swagger-ui.html`
- Santé de l'application : `http://localhost:8080/actuator/health`

### Déclencher l'ingestion des 7 manuels officiels dans ChromaDB
Une fois le backend démarré (le catalogue des 6 véhicules et 7 manuels est synchronisé automatiquement par `CorpusCatalogSeeder`) :
```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/manuals/ingest"
```
*(L'opération prend quelques minutes la première fois selon la vitesse du modèle d'embeddings ; les appels suivants ignorent les PDF déjà indexés grâce au contrôle SHA-256 !)*

---

## 4. Lancement de l'Application Mobile Native (React Native / Expo — Android & iOS)

```powershell
Set-Location "C:\Users\najwa\car-user-manual-assistant\mobile"
npm install
npm run typecheck
npm test
npx expo start
```

### Configuration réseau Mobile ↔ Backend local (Très important !)
| Environnement mobile | URL à configurer (dans `.env` ou l'écran **Settings** de l'app — persistée sur l'appareil) |
| :--- | :--- |
| **Émulateur Android (Android Studio)** | `http://10.0.2.2:8080/api` *(valeur par défaut sur Android)* |
| **Simulateur iOS** | `http://localhost:8080/api` |
| **Téléphone Android physique (Expo Go ou APK sur même Wi-Fi)** | `http://<IP_LOCALE_PC>:8080/api` *(trouvez votre IP avec `ipconfig` sous Windows, ex. `http://192.168.1.15:8080/api`, autorisez le port TCP 8080 dans le Pare-feu Windows, et utilisez le bouton **Test** dans Settings)* |

### Génération d'un APK Android installable
Le projet est préconfiguré pour Android (`package: com.carmanual.assistant`, `usesCleartextTraffic: true`, icônes natives dans `mobile/assets/`, et profils `eas.json`).

- **Option 1 — Build Cloud EAS (recommandée, sans installer Android Studio)** :
  ```powershell
  Set-Location "C:\Users\najwa\car-user-manual-assistant\mobile"
  npx eas-cli login
  npm run build:apk:eas
  ```
  EAS génère un lien direct de téléchargement du fichier `.apk` installable sur n'importe quel smartphone Android.

- **Option 2 — Build local Gradle (avec Android SDK + JDK 17/21 configurés)** :
  ```powershell
  Set-Location "C:\Users\najwa\car-user-manual-assistant\mobile"
  npm run prebuild:android
  Set-Location "android"
  .\gradlew.bat assembleRelease
  ```
  L'APK généré se trouve dans `mobile/android/app/build/outputs/apk/release/app-release.apk`.

---

## 5. Environnement de Production (Bonnes pratiques)
- Changer `JPA_DDL_AUTO=validate` (et introduire Flyway/Liquibase pour les migrations SQL).
- Restreindre `CORS_ALLOWED_ORIGINS` au domaine/app exact.
- Activer HTTPS (reverse proxy Nginx / Caddy / Cloud Load Balancer).
- Stocker les secrets dans un coffre-fort (*Vault* / *AWS Secrets Manager*), jamais dans le dépôt Git.
- Déployer les PDF officiels sur un stockage objet privé (S3 / MinIO) via une implémentation cloud du service de stockage.
