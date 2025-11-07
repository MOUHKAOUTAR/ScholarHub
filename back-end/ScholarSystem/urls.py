from django.urls import path, include
from . import views
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView, TokenBlacklistView
from rest_framework.routers import DefaultRouter

# Importez directement depuis le module views actuel
from .views import (
    RegisterView, EmailOrUsernameTokenObtainPairView,
    PublicationViewSet, ChatMessageViewSet,
    ChatbotViewSet, DocumentViewSet
)

router = DefaultRouter()
router.register(r'publications', PublicationViewSet)
router.register(r'messages', ChatMessageViewSet, basename='message')
router.register(r'chatbot', ChatbotViewSet, basename='chatbot')
router.register(r'documents', DocumentViewSet)

urlpatterns = [
   
    path('register/', RegisterView.as_view(), name='register'),  # ✅ Correction
    path('login/', EmailOrUsernameTokenObtainPairView.as_view(), name='login'),  # ✅ Correction
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', TokenBlacklistView.as_view(), name='token_blacklist'),
    path('', include(router.urls)),
   
]