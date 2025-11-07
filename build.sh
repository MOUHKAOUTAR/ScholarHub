#!/bin/bash

# Script de build et déploiement pour ScholarSystem
set -e

echo "🚀 Démarrage du build et déploiement de ScholarSystem..."

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé. Veuillez l'installer d'abord."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé. Veuillez l'installer d'abord."
    exit 1
fi

# Vérifier l'existence du fichier .env
if [ ! -f .env ]; then
    echo "⚠️  Fichier .env non trouvé. Copie du fichier d'exemple..."
    cp env.example .env
    echo "📝 Veuillez configurer le fichier .env avec vos paramètres avant de continuer."
    echo "🔑 N'oubliez pas de changer la clé secrète Django et le mot de passe de la base de données!"
    exit 1
fi

# Charger les variables d'environnement
source .env

echo "🔧 Configuration détectée:"
echo "   - Base de données: $POSTGRES_DB"
echo "   - Utilisateur DB: $POSTGRES_USER"
echo "   - Port Backend: $BACKEND_PORT"
echo "   - Port Frontend: $FRONTEND_PORT"

# Nettoyer les anciens conteneurs et images (optionnel)
read -p "🧹 Voulez-vous nettoyer les anciens conteneurs et images? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 Nettoyage des conteneurs et images..."
    docker-compose down --rmi all --volumes --remove-orphans
    docker system prune -f
fi

# Construire les images
echo "🔨 Construction des images Docker..."
docker-compose build --no-cache

# Démarrer les services
echo "🚀 Démarrage des services..."
docker-compose up -d

# Attendre que les services soient prêts
echo "⏳ Attente que les services soient prêts..."
sleep 30

# Vérifier la santé des services
echo "🏥 Vérification de la santé des services..."

# Vérifier la base de données
if docker-compose exec -T db pg_isready -U $POSTGRES_USER; then
    echo "✅ Base de données: OK"
else
    echo "❌ Base de données: ERREUR"
fi

# Vérifier le backend
if curl -f http://localhost:$BACKEND_PORT/health/ > /dev/null 2>&1; then
    echo "✅ Backend Django: OK"
else
    echo "❌ Backend Django: ERREUR"
fi

# Vérifier le frontend
if curl -f http://localhost:$FRONTEND_PORT/health > /dev/null 2>&1; then
    echo "✅ Frontend Angular: OK"
else
    echo "❌ Frontend Angular: ERREUR"
fi

echo ""
echo "🎉 Déploiement terminé!"
echo ""
echo "📱 Accès à l'application:"
echo "   - Frontend: http://localhost:$FRONTEND_PORT"
echo "   - Backend API: http://localhost:$BACKEND_PORT"
echo "   - Admin Django: http://localhost:$BACKEND_PORT/admin"
echo "   - Base de données: localhost:$DATABASE_PORT"
echo ""
echo "🔧 Commandes utiles:"
echo "   - Voir les logs: docker-compose logs -f"
echo "   - Arrêter: docker-compose down"
echo "   - Redémarrer: docker-compose restart"
echo "   - Mettre à jour: docker-compose pull && docker-compose up -d"
echo ""
echo "📚 Documentation: https://docs.docker.com/compose/"
