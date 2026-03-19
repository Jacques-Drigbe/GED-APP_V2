# 🗂️ GED Platform — Gestion Électronique de Documents
**Solution développée par IVOPREST • Côte d'Ivoire**

---

## Architecture

```
ged-app/
├── backend/          # API Laravel 11
└── frontend/         # React 18 + TypeScript + TailwindCSS
```

---

## ⚙️ Installation du Backend (Laravel)

### Prérequis
- PHP 8.2+
- Composer 2.x
- MySQL 8.0+ ou SQLite
- Node.js 18+ (pour le frontend)

### 1. Installer les dépendances
```bash
cd backend
composer install
```

### 2. Configurer l'environnement
```bash
cp .env.example .env
php artisan key:generate
```

Éditez `.env` avec vos paramètres de base de données :
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ged_db
DB_USERNAME=root
DB_PASSWORD=votre_mot_de_passe
```

### 3. Créer la base de données MySQL
```sql
CREATE DATABASE ged_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Exécuter les migrations et le seeder
```bash
php artisan migrate
php artisan db:seed
```

### 5. Configurer le stockage
```bash
php artisan storage:link
```

### 6. Configurer les rôles Spatie
```bash
php artisan permission:cache-reset
```

### 7. Lancer le serveur de développement
```bash
php artisan serve
# API disponible sur http://localhost:8000
```

---

## ⚙️ Installation du Frontend (React)

### 1. Installer les dépendances
```bash
cd frontend
npm install
```

### 2. Configurer l'environnement
```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:8000/api
```

### 3. Lancer le serveur de développement
```bash
npm run dev
# Frontend disponible sur http://localhost:3000
```

### 4. Build de production
```bash
npm run build
```

---

## 👤 Comptes de démonstration

| Rôle          | Email                         | Mot de passe    |
|---------------|-------------------------------|-----------------|
| Administrateur| admin@ged-ivoprest.ci         | Admin@GED2024!  |
| Éditeur       | editeur@ged-ivoprest.ci       | Editor@2024!    |
| Lecteur       | lecteur@ged-ivoprest.ci       | Reader@2024!    |

---

## 📡 Endpoints API principaux

### Authentification
| Méthode | Endpoint               | Description           |
|---------|------------------------|-----------------------|
| POST    | /api/auth/login        | Connexion             |
| POST    | /api/auth/logout       | Déconnexion           |
| GET     | /api/auth/me           | Profil utilisateur    |
| PUT     | /api/auth/profile      | Mise à jour profil    |
| PUT     | /api/auth/password     | Changement mot de passe|

### Documents
| Méthode | Endpoint                              | Description          |
|---------|---------------------------------------|----------------------|
| GET     | /api/documents                        | Liste paginée        |
| POST    | /api/documents                        | Créer un document    |
| GET     | /api/documents/{id}                   | Détail document      |
| PUT     | /api/documents/{id}                   | Mettre à jour        |
| DELETE  | /api/documents/{id}                   | Supprimer            |
| POST    | /api/documents/{id}/upload            | Upload fichier       |
| GET     | /api/documents/{id}/download          | Télécharger          |
| GET     | /api/documents/{id}/preview           | Prévisualiser        |
| POST    | /api/documents/{id}/lock              | Verrouiller          |
| POST    | /api/documents/{id}/unlock            | Déverrouiller        |
| POST    | /api/documents/{id}/archive           | Archiver             |
| POST    | /api/documents/{id}/share             | Partager             |
| GET     | /api/documents/{id}/versions          | Versions             |
| GET     | /api/documents/{id}/comments          | Commentaires         |

### Dossiers
| Méthode | Endpoint               | Description           |
|---------|------------------------|-----------------------|
| GET     | /api/folders           | Liste dossiers        |
| POST    | /api/folders           | Créer dossier         |
| PUT     | /api/folders/{id}      | Modifier dossier      |
| DELETE  | /api/folders/{id}      | Supprimer dossier     |
| POST    | /api/folders/{id}/move | Déplacer dossier      |
| POST    | /api/folders/{id}/share| Partager dossier      |

### Workflows
| Méthode | Endpoint                        | Description           |
|---------|---------------------------------|-----------------------|
| GET     | /api/workflows                  | Liste workflows       |
| POST    | /api/workflows                  | Créer workflow        |
| POST    | /api/workflows/{id}/approve     | Approuver             |
| POST    | /api/workflows/{id}/reject      | Rejeter               |
| GET     | /api/pending-approvals          | Mes approbations      |

---

## 🔐 Rôles & Permissions

| Permission         | Admin | Éditeur | Lecteur |
|--------------------|:-----:|:-------:|:-------:|
| Voir documents     | ✅    | ✅      | ✅      |
| Créer documents    | ✅    | ✅      | ❌      |
| Modifier documents | ✅    | ✅      | ❌      |
| Supprimer documents| ✅    | ❌      | ❌      |
| Partager documents | ✅    | ✅      | ❌      |
| Gérer utilisateurs | ✅    | ❌      | ❌      |
| Voir audit logs    | ✅    | ❌      | ❌      |
| Gérer workflows    | ✅    | ✅      | ❌      |
| Approuver workflow | ✅    | ✅      | ❌      |

---

## 🗄️ Structure de la base de données

| Table                | Description                        |
|----------------------|------------------------------------|
| users                | Utilisateurs                       |
| folders              | Dossiers                           |
| folder_shares        | Partages de dossiers               |
| documents            | Documents                          |
| document_versions    | Historique des versions            |
| document_tags        | Association documents-tags         |
| document_shares      | Partages de documents              |
| tags                 | Étiquettes                         |
| comments             | Commentaires sur documents         |
| workflows            | Circuits de validation             |
| workflow_approvals   | Approbations par étape             |
| activity_log         | Journal d'audit (Spatie)           |
| roles / permissions  | Gestion des droits (Spatie)        |

---

## 🚀 Déploiement production

### Variables d'environnement importantes
```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://votre-domaine.ci

# Stockage S3 (recommandé en production)
DOCUMENT_DISK=s3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_BUCKET=ged-ivoprest-docs
```

### Commandes de déploiement
```bash
composer install --optimize-autoloader --no-dev
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force
```

---

## 📦 Technologies utilisées

### Backend
- **Laravel 11** — Framework PHP
- **Laravel Sanctum** — Authentification API par token
- **Spatie Laravel Permission** — Gestion des rôles/permissions
- **Spatie Laravel Activitylog** — Journal d'audit
- **Spatie Laravel Query Builder** — Filtres et tri avancés

### Frontend
- **React 18** — Framework UI
- **TypeScript** — Typage statique
- **React Query** — Gestion du state serveur
- **Zustand** — State management global
- **React Hook Form + Zod** — Formulaires et validation
- **Axios** — Client HTTP
- **Lucide React** — Icônes

---

*Développé par DRIGBE Audrey Jacques Marie — ENSIT 2021-2022 — Encadré par M. Edouard Say KOULOU, IVOPREST*
