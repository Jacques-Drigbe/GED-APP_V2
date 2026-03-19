# 🚀 Guide d'installation sur GitHub Codespaces

## Étape 1 — Créer un dépôt GitHub

1. Allez sur [github.com](https://github.com) et connectez-vous
2. Cliquez sur **"New repository"** (bouton vert en haut à droite)
3. Remplissez :
   - **Repository name** : `ged-platform`
   - **Visibility** : Private (recommandé)
   - **Ne pas** cocher "Add a README" (votre projet en a déjà un)
4. Cliquez **"Create repository"**

---

## Étape 2 — Pousser le projet sur GitHub

Depuis votre terminal local, dans le dossier `ged-app/` :

```bash
cd ged-app/

# Initialiser Git
git init
git add .
git commit -m "feat: initial GED Platform commit"

# Connecter à votre dépôt GitHub (remplacez VOTRE_USERNAME)
git remote add origin https://github.com/VOTRE_USERNAME/ged-platform.git
git branch -M main
git push -u origin main
```

> 💡 **Alternative** : Vous pouvez aussi glisser-déposer le fichier ZIP directement dans l'interface GitHub.

---

## Étape 3 — Ouvrir dans GitHub Codespaces

1. Allez sur votre dépôt GitHub : `github.com/VOTRE_USERNAME/ged-platform`
2. Cliquez sur le bouton vert **`<> Code`**
3. Sélectionnez l'onglet **"Codespaces"**
4. Cliquez **"Create codespace on main"**

GitHub va :
- 🏗️ Construire le conteneur Docker (PHP 8.2 + Node 20 + MySQL)
- ⚙️ Exécuter automatiquement `.devcontainer/setup.sh`
- 📦 Installer toutes les dépendances (Composer + npm)
- 🗃️ Créer et migrer la base de données
- 🌱 Insérer les données initiales

> ⏱️ Le premier démarrage prend environ **3 à 5 minutes**.

---

## Étape 4 — Démarrer l'application

Une fois le Codespace prêt, ouvrez le terminal intégré (`Ctrl+` `` ` ``) et lancez :

```bash
bash scripts/start-all.sh
```

Ou démarrez séparément dans deux terminaux :

```bash
# Terminal 1 — Backend Laravel
bash scripts/start-backend.sh

# Terminal 2 — Frontend React
bash scripts/start-frontend.sh
```

---

## Étape 5 — Accéder à l'application

Codespaces va automatiquement vous proposer d'ouvrir les ports dans un navigateur.

| Service       | Port  | URL automatique                              |
|---------------|-------|----------------------------------------------|
| 🖥️ Frontend  | 5173  | `https://CODESPACE-5173.app.github.dev`      |
| 🔧 API Laravel| 8000  | `https://CODESPACE-8000.app.github.dev`      |

> 💡 Les URLs exactes apparaissent dans l'onglet **"Ports"** en bas de VS Code.

### ⚠️ Configurer le .env frontend avec l'URL Codespace

Le script setup.sh le fait automatiquement, mais si besoin :

```bash
# Récupérer l'URL de votre API
echo "https://${CODESPACE_NAME}-8000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/api"

# Mettre à jour le .env frontend
echo "VITE_API_URL=https://${CODESPACE_NAME}-8000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/api" > frontend/.env
```

---

## 🔑 Comptes de connexion

| Rôle          | Email                         | Mot de passe    |
|---------------|-------------------------------|-----------------|
| Administrateur| admin@ged-ivoprest.ci         | Admin@GED2024!  |
| Éditeur       | editeur@ged-ivoprest.ci       | Editor@2024!    |
| Lecteur       | lecteur@ged-ivoprest.ci       | Reader@2024!    |

---

## 🛠️ Commandes utiles dans le Codespace

```bash
# ── Laravel ───────────────────────────────────────────
cd backend

# Voir les routes API
php artisan route:list --path=api

# Re-migrer (remet tout à zéro)
php artisan migrate:fresh --seed

# Vider les caches
php artisan optimize:clear

# Logs en temps réel
tail -f storage/logs/laravel.log

# ── MySQL ─────────────────────────────────────────────
mysql -u root -proot ged_db

# ── npm ───────────────────────────────────────────────
cd frontend
npm run build     # Build de production
npm run preview   # Prévisualiser le build
```

---

## ❓ Résolution de problèmes

### "Connection refused" sur l'API
```bash
# Vérifier que MySQL tourne
sudo service mysql status
sudo service mysql start

# Vérifier la connexion
cd backend && php artisan migrate:status
```

### "CORS error" dans le navigateur
```bash
# Vérifier que les ports sont bien publics dans l'onglet Ports de VS Code
# Et que le .env frontend pointe vers la bonne URL
cat frontend/.env
```

### Réinitialiser complètement
```bash
cd backend
php artisan migrate:fresh --seed
php artisan optimize:clear
```

---

*GED Platform — IVOPREST • Côte d'Ivoire*  
*Développé par DRIGBE Audrey Jacques Marie — ENSIT 2021-2022*
