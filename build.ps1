# Script de build pour ScholarSystem (Windows PowerShell)
Write-Host "🚀 Démarrage du build et déploiement de ScholarSystem..." -ForegroundColor Green

# Vérifier Docker
try {
    docker --version | Out-Null
    Write-Host "✅ Docker détecté" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker n'est pas installé" -ForegroundColor Red
    exit 1
}

# Vérifier .env
if (-not (Test-Path ".env")) {
    Write-Host "⚠️  Fichier .env non trouvé. Copie du fichier d'exemple..." -ForegroundColor Yellow
    Copy-Item "env.example" ".env"
    Write-Host "📝 Configurez le fichier .env avant de continuer" -ForegroundColor Red
    exit 1
}

# Construire et démarrer
Write-Host "🔨 Construction des images..." -ForegroundColor Cyan
docker-compose build

Write-Host "🚀 Démarrage des services..." -ForegroundColor Cyan
docker-compose up -d

Write-Host "🎉 Déploiement terminé!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:80" -ForegroundColor White
Write-Host "Backend: http://localhost:8000" -ForegroundColor White
