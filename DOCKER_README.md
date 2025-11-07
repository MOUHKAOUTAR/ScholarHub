# 🐳 Guide Docker pour ScholarSystem

Ce guide vous explique comment déployer ScholarSystem avec Docker et Docker Compose.

## 📋 Prérequis

- Docker (version 20.10+)
- Docker Compose (version 2.0+)
- Git

## 🚀 Déploiement rapide

### 1. Cloner le projet
```bash
git clone <votre-repo>
cd ScholarSystem
```

### 2. Configurer l'environnement
```bash
# Copier le fichier d'exemple
cp env.example .env

# Éditer le fichier .env avec vos paramètres
nano .env
```

**⚠️ Important :** Modifiez au minimum :
- `DJANGO_SECRET_KEY` : Générez une clé secrète unique
- `POSTGRES_PASSWORD` : Choisissez un mot de passe sécurisé

### 3. Lancer avec le script automatique
```bash
# Rendre le script exécutable
chmod +x build.sh

# Lancer le déploiement
./build.sh
```

### 4. Ou lancer manuellement
```bash
# Construire les images
docker-compose build

# Démarrer les services
docker-compose up -d

# Vérifier les logs
docker-compose logs -f
```

## 🌐 Accès à l'application

Une fois déployé, accédez à :

- **Frontend Angular** : http://localhost:80
- **Backend Django** : http://localhost:8000
- **Admin Django** : http://localhost:8000/admin
- **API REST** : http://localhost:8000/api/
- **Base de données** : localhost:5432

## 🔧 Commandes utiles

### Gestion des services
```bash
# Voir l'état des services
docker-compose ps

# Voir les logs
docker-compose logs -f [service_name]

# Redémarrer un service
docker-compose restart [service_name]

# Arrêter tous les services
docker-compose down

# Arrêter et supprimer les volumes
docker-compose down -v
```

### Maintenance
```bash
# Mettre à jour les images
docker-compose pull

# Reconstruire les images
docker-compose build --no-cache

# Nettoyer Docker
docker system prune -f
```

### Base de données
```bash
# Accéder à la base de données
docker-compose exec db psql -U postgres -d scholarsystem

# Sauvegarder la base
docker-compose exec db pg_dump -U postgres scholarsystem > backup.sql

# Restaurer la base
docker-compose exec -T db psql -U postgres -d scholarsystem < backup.sql
```

## 🏗️ Architecture des services

### Backend (Django)
- **Port** : 8000
- **Base de données** : PostgreSQL
- **Serveur WSGI** : Gunicorn
- **Variables d'environnement** : Via fichier .env

### Frontend (Angular)
- **Port** : 80
- **Serveur** : Nginx
- **Build** : Production optimisée
- **Routing** : SPA support

### Base de données (PostgreSQL)
- **Port** : 5432
- **Volume persistant** : postgres_data
- **Health checks** : Automatiques

### Nginx (Reverse Proxy - Optionnel)
- **Port** : 8080
- **Routage** : API → Backend, Pages → Frontend
- **CORS** : Configuré automatiquement

## 🔒 Sécurité

### Variables d'environnement critiques
```bash
# À changer absolument en production
DJANGO_SECRET_KEY=your-super-secret-key-here
POSTGRES_PASSWORD=your_secure_password_here

# À configurer selon votre environnement
ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com
DEBUG=False
```

### Bonnes pratiques
- Ne jamais commiter le fichier `.env`
- Utiliser des mots de passe forts
- Limiter l'accès aux ports exposés
- Mettre à jour régulièrement les images Docker

## 🐛 Dépannage

### Problèmes courants

#### 1. Ports déjà utilisés
```bash
# Vérifier les ports utilisés
netstat -tulpn | grep :8000
netstat -tulpn | grep :80

# Arrêter les services qui utilisent ces ports
sudo systemctl stop apache2  # Si Apache utilise le port 80
```

#### 2. Erreurs de base de données
```bash
# Vérifier les logs de la base
docker-compose logs db

# Redémarrer la base de données
docker-compose restart db

# Vérifier la connectivité
docker-compose exec backend python manage.py dbshell
```

#### 3. Erreurs de build
```bash
# Nettoyer le cache Docker
docker system prune -f

# Reconstruire sans cache
docker-compose build --no-cache

# Vérifier l'espace disque
df -h
```

#### 4. Problèmes de permissions
```bash
# Corriger les permissions des volumes
sudo chown -R $USER:$USER ./back-end/media
sudo chown -R $USER:$USER ./back-end/staticfiles
```

### Logs détaillés
```bash
# Logs du backend
docker-compose logs -f backend

# Logs du frontend
docker-compose logs -f frontend

# Logs de la base de données
docker-compose logs -f db

# Logs de nginx (si utilisé)
docker-compose logs -f nginx
```

## 📊 Monitoring

### Health checks
```bash
# Vérifier la santé des services
curl http://localhost:8000/health/
curl http://localhost/health

# Vérifier la base de données
docker-compose exec db pg_isready -U postgres
```

### Métriques
```bash
# Utilisation des ressources
docker stats

# Espace disque des volumes
docker system df -v
```

## 🔄 Mise à jour

### Mise à jour du code
```bash
# Récupérer les dernières modifications
git pull origin main

# Reconstruire et redémarrer
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Mise à jour des images
```bash
# Mettre à jour les images de base
docker-compose pull

# Redémarrer avec les nouvelles images
docker-compose up -d
```

## 📚 Ressources

- [Documentation Docker](https://docs.docker.com/)
- [Documentation Docker Compose](https://docs.docker.com/compose/)
- [Documentation Django](https://docs.djangoproject.com/)
- [Documentation Angular](https://angular.io/docs)
- [Documentation PostgreSQL](https://www.postgresql.org/docs/)

## 🆘 Support

En cas de problème :
1. Vérifiez les logs : `docker-compose logs -f`
2. Consultez ce guide de dépannage
3. Vérifiez la documentation officielle
4. Créez une issue sur le repository

---

**Note** : Ce guide est optimisé pour un environnement de développement/production. Adaptez les paramètres de sécurité selon vos besoins.
