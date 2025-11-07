from django.shortcuts import render
from django.http import HttpResponse, FileResponse, Http404, JsonResponse
from django.contrib.auth.models import User
from .serializers import RegisterSerializer  # ✅ CORRIGÉ: avec le point devant
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate, login
from django.middleware.csrf import get_token
from rest_framework.decorators import api_view
from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from .models import Publication, ChatMessage, ChatbotInteraction, Document
from transformers import pipeline
import re
import torch
from datetime import datetime
from django.db import models
from django.db.models import Q
import os
from django.conf import settings
import json
from rest_framework import permissions
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from django.utils import timezone

from .serializers import (
    PublicationSerializer, ChatMessageSerializer,
    ChatbotInteractionSerializer, DocumentSerializer
)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    
    def post(self, request):
        print("Register data received:", request.data)
        
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response({
                "message": "User created successfully",
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email
                }
            }, status=status.HTTP_201_CREATED)
        
        print("Register errors:", serializer.errors)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LoginView(APIView):
    permission_classes = [AllowAny]
    
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        
        print(f"Login attempt - Username: {username}, Password: {password}")
        
        if not username or not password:
            return Response({
                'error': 'Username and password are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        user = authenticate(request, username=username, password=password)
        
        if user is not None:
            login(request, user)
            return Response({
                'detail': 'Connexion réussie',
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email
                },
                'csrf_token': get_token(request)
            }, status=status.HTTP_200_OK)
        else:
            print("Authentication failed")
            return Response({
                'error': 'Identifiants incorrects'
            }, status=status.HTTP_401_UNAUTHORIZED)
class PublicationViewSet(viewsets.ModelViewSet):
    queryset = Publication.objects.all().order_by('-created_at')
    serializer_class = PublicationSerializer
    permission_classes = [permissions.AllowAny]  # Permet l'accès non authentifié en lecture
    
    def get_serializer_context(self):
        """
        ✅ CRITICAL: Ajouter le request au context pour que is_owner fonctionne
        """
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def list(self, request, *args, **kwargs):
        """Liste toutes les publications"""
        try:
            print("📥 GET /publications/ - Récupération des publications")
            queryset = self.get_queryset()
            serializer = self.get_serializer(queryset, many=True)
            print(f"✅ {len(serializer.data)} publications retournées")
            return Response(serializer.data)
        except Exception as e:
            print(f"❌ Erreur dans list(): {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': f'Erreur lors de la récupération: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def create(self, request, *args, **kwargs):
        try:
            print(f"📝 POST /publications/ - Création d'une publication")
            print(f"Received data: {request.data}")
            print(f"Received files: {request.FILES}")
            
            # Validate required fields
            if not request.data.get('title'):
                return Response({'error': 'Title is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            if not request.data.get('content'):
                return Response({'error': 'Abstract/Content is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            if not request.data.get('domain'):
                return Response({'error': 'Domain is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            if not request.data.get('author_name'):
                return Response({'error': 'Author name is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if document is uploaded
            if 'document' not in request.FILES:
                return Response({'error': 'Document file is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Validate file size (20MB for documents, 5MB for images)
            document_file = request.FILES.get('document')
            if document_file and document_file.size > 20 * 1024 * 1024:
                return Response({'error': 'Document file size must be less than 20MB'}, status=status.HTTP_400_BAD_REQUEST)
            
            cover_image = request.FILES.get('cover_image')
            if cover_image and cover_image.size > 5 * 1024 * 1024:
                return Response({'error': 'Cover image size must be less than 5MB'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Process tags
            tags_data = request.data.get('tags', '[]')
            if isinstance(tags_data, str):
                try:
                    tags = json.loads(tags_data)
                except json.JSONDecodeError:
                    tags = [tag.strip() for tag in tags_data.split(',') if tag.strip()]
            else:
                tags = tags_data
            
            print(f"Processed tags: {tags}")
            
            # Create the publication data
            publication_data = {
                'title': request.data.get('title'),
                'content': request.data.get('content'),
                'domain': request.data.get('domain'),
                'author_name': request.data.get('author_name'),
                'tags': tags,
                'document': document_file,
                'cover_image': cover_image
            }
            
            print(f"Publication data: {publication_data}")
            
            serializer = self.get_serializer(data=publication_data)
            if serializer.is_valid():
                print("✅ Serializer is valid")
                self.perform_create(serializer)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            else:
                print(f"❌ Serializer errors: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
                
        except Exception as e:
            print(f"❌ Error creating publication: {e}")
            import traceback
            traceback.print_exc()
            return Response({'error': 'An error occurred while creating the publication'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def perform_create(self, serializer):
        """S'assurer que l'utilisateur connecté devient l'auteur"""
        try:
            author_name = self.request.data.get('author_name', '').strip()
            
            # Si l'utilisateur est connecté, utiliser son compte
            if self.request.user.is_authenticated:
                user = self.request.user
                # Mettre à jour le nom d'auteur si fourni
                if author_name and author_name != user.username:
                    user.first_name = author_name
                    user.save()
            else:
                # Logique pour les utilisateurs non connectés (existant)
                if not author_name:
                    author_name = 'Anonymous'
                
                user = User.objects.filter(username=author_name).first()
                if not user:
                    base_username = re.sub(r'[^a-zA-Z0-9_]', '_', author_name.lower())
                    base_username = re.sub(r'_+', '_', base_username).strip('_')
                    
                    if not base_username or len(base_username) < 3:
                        base_username = 'author'
                    
                    username = base_username
                    counter = 1
                    
                    while User.objects.filter(username=username).exists():
                        username = f"{base_username}_{counter}"
                        counter += 1
                    
                    name_parts = author_name.split()
                    first_name = name_parts[0] if name_parts else author_name
                    last_name = ' '.join(name_parts[1:]) if len(name_parts) > 1 else ''
                    
                    user = User.objects.create_user(
                        username=username,
                        first_name=first_name,
                        last_name=last_name,
                        password='default123'
                    )
            
            serializer.save(author=user)
            
        except Exception as e:
            print(f"❌ Error in perform_create: {e}")
            import traceback
            traceback.print_exc()
            serializer.save()

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def my_publications(self, request):
        """Récupérer seulement les publications de l'utilisateur connecté"""
        publications = Publication.objects.filter(author=request.user)
        page = self.paginate_queryset(publications)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(publications, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        tag = request.query_params.get('tag', '')
        domain = request.query_params.get('domain', '')
        author = request.query_params.get('author', '')
        date = request.query_params.get('date', '')

        publications = Publication.objects.all()

        if query:
            publications = publications.filter(
                models.Q(title__icontains=query) |
                models.Q(content__icontains=query)
            )

        if tag:
            publications = publications.filter(tags__icontains=tag)

        if domain:
            publications = publications.filter(domain__icontains=domain)

        if author:
            publications = publications.filter(author_name__icontains=author)

        if date:
            publications = publications.filter(created_at__date=date)

        serializer = self.get_serializer(publications, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def like(self, request, pk=None):
        """Liker une publication"""
        try:
            publication = self.get_object()
            publication.likes += 1
            publication.save()
            
            return Response({
                'likes': publication.likes,
                'dislikes': publication.dislikes
            })
        except Exception as e:
            print(f"❌ Erreur dans like(): {str(e)}")
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def dislike(self, request, pk=None):
        """Disliker une publication"""
        try:
            publication = self.get_object()
            publication.dislikes += 1
            publication.save()
            
            return Response({
                'likes': publication.likes,
                'dislikes': publication.dislikes
            })
        except Exception as e:
            print(f"❌ Erreur dans dislike(): {str(e)}")
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[permissions.AllowAny])
    def comment(self, request, pk=None):
        """Ajouter un commentaire"""
        try:
            publication = self.get_object()
            content = request.data.get('content', '').strip()
            user = request.data.get('user', request.user.username)
            
            if not content:
                return Response({'error': 'Le contenu du commentaire est requis'}, status=status.HTTP_400_BAD_REQUEST)
            
            comment_data = {
                'user': user,
                'content': content,
                'timestamp': timezone.now().isoformat()
            }
            
            if not publication.comments:
                publication.comments = []
                
            publication.comments.append(comment_data)
            publication.save()
            
            serializer = self.get_serializer(publication)
            return Response(serializer.data)
            
        except Exception as e:
            print(f"❌ Erreur dans comment(): {str(e)}")
            import traceback
            traceback.print_exc()
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['delete'], permission_classes=[permissions.IsAuthenticated], url_path='comment/(?P<comment_index>[0-9]+)')
    def delete_comment(self, request, pk=None, comment_index=None):
        """Supprimer un commentaire"""
        try:
            publication = self.get_object()
            comment_index = int(comment_index)
            
            if 0 <= comment_index < len(publication.comments):
                comment = publication.comments[comment_index]
                
                # Vérifier que l'utilisateur est l'auteur du commentaire
                if comment.get('user') != request.user.username:
                    return Response(
                        {'error': 'Vous ne pouvez supprimer que vos propres commentaires'},
                        status=status.HTTP_403_FORBIDDEN
                    )
                
                del publication.comments[comment_index]
                publication.save()
                
                serializer = self.get_serializer(publication)
                return Response(serializer.data)
            else:
                return Response({'error': 'Commentaire non trouvé'}, status=status.HTTP_404_NOT_FOUND)
                
        except Exception as e:
            print(f"❌ Erreur dans delete_comment(): {str(e)}")
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def clean_comments(self, request, pk=None):
        """Vider tous les commentaires - Réservé à l'auteur ou admin"""
        publication = self.get_object()
        
        # Seul l'auteur de la publication peut vider les commentaires
        if publication.author != request.user and not request.user.is_staff:
            return Response(
                {'error': 'Non autorisé à vider les commentaires'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Vider tous les commentaires
        publication.comments = []
        publication.save()
        
        return Response({
            'message': 'Tous les commentaires ont été supprimés',
            'comments': publication.comments
        })

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        """Télécharger le document"""
        try:
            publication = self.get_object()
            
            if not publication.document:
                raise Http404("Document not found")
            
            # Ajouter un commentaire de téléchargement
            download_comment = {
                'user': request.user.username if request.user.is_authenticated else 'Anonymous',
                'content': 'Downloaded this publication',
                'timestamp': timezone.now().isoformat(),
                'type': 'download'
            }
            
            if not publication.comments:
                publication.comments = []
                
            publication.comments.append(download_comment)
            publication.save()
            
            return FileResponse(
                publication.document.open('rb'),
                as_attachment=True,
                filename=publication.document.name
            )
            
        except Exception as e:
            print(f"❌ Erreur dans download(): {str(e)}")
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        """Supprimer une publication"""
        try:
            publication = self.get_object()
            
            # Vérifier que l'utilisateur est le propriétaire
            if not request.user.is_authenticated:
                return Response(
                    {'error': 'Authentification requise'},
                    status=status.HTTP_401_UNAUTHORIZED
                )
            
            if publication.author != request.user and not request.user.is_staff:
                return Response(
                    {'error': 'Vous ne pouvez supprimer que vos propres publications'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            publication.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
            
        except Exception as e:
            print(f"❌ Erreur dans destroy(): {str(e)}")
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    



class EmailOrUsernameTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username_or_email = attrs.get('username')
        password = attrs.get('password')
        
        user = None
        username = None
        
        if username_or_email:
            if re.match(r"[^@]+@[^@]+\.[^@]+", username_or_email):
                try:
                    user = User.objects.get(email=username_or_email)
                    username = user.username
                except User.DoesNotExist:
                    username = None
            else:
                username = username_or_email
        
        user = authenticate(username=username, password=password)
        
        if not user:
            from rest_framework_simplejwt.exceptions import AuthenticationFailed
            raise AuthenticationFailed('No active account found with the given credentials')
        
        data = super().validate({'username': username, 'password': password})
        
        data.update({
            'role': 'admin' if user.is_staff or user.is_superuser else 'user',
            'email': user.email,
            'date_joined': user.date_joined.strftime('%Y-%m-%d'),
            'username': user.username
        })
        
        return data

class EmailOrUsernameTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailOrUsernameTokenObtainPairSerializer

def gemini_view(request):
    prompt = request.GET.get("prompt", "Hello")
    genai.configure(api_key=settings.GOOGLE_API_KEY)
    model = genai.GenerativeModel("gemini-1.5-flash")
    response = model.generate_content(prompt)
    return JsonResponse({"response": response.text})

# ... [tout votre code existant] ...

class ChatMessageViewSet(viewsets.ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChatMessage.objects.filter(
            models.Q(sender=self.request.user) |
            models.Q(receiver=self.request.user)
        ).order_by('timestamp')

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)

class ChatbotViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.qa_model = None

    def _get_qa_model(self):
        if self.qa_model is None:
            try:
                self.qa_model = pipeline(
                    "question-answering",
                    model="deepset/roberta-base-squad2",
                    tokenizer="deepset/roberta-base-squad2"
                )
            except Exception as e:
                print(f"Error loading QA model: {e}")
                return None
        return self.qa_model

    def _get_simple_response(self, query, context):
        query_lower = query.lower()
        
        if any(word in query_lower for word in ['hello', 'hi', 'bonjour', 'salut']):
            return "Bonjour! Je suis l'assistant de recherche de votre système Scholar. Comment puis-je vous aider aujourd'hui?"
        
        elif any(word in query_lower for word in ['help', 'aide', 'aider']):
            return "Je peux vous aider à rechercher des publications et documents. Posez-moi des questions sur des sujets spécifiques!"
        
        elif any(word in query_lower for word in ['publication', 'document', 'recherche', 'search']):
            if context and "No specific documents" not in context:
                return f"Voici ce que j'ai trouvé dans nos documents: {context}"
            else:
                return "Je n'ai pas trouvé de documents spécifiques à votre recherche. Essayez avec d'autres mots-clés ou téléchargez des documents pertinents."
        
        else:
            if context and "No specific documents" not in context:
                return f"Voici les informations pertinentes que j'ai trouvées: {context}"
            else:
                return "Je n'ai pas trouvé d'informations spécifiques à votre question. Pouvez-vous reformuler ou essayer avec d'autres mots-clés?"

    @action(detail=False, methods=['post'])
    def ask(self, request):
        try:
            query = request.data.get('query')
            if not query:
                return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)
            
            context = self._get_relevant_context(query)
            
            qa_model = self._get_qa_model()
            if qa_model:
                try:
                    result = qa_model(question=query, context=context)
                    response_text = result['answer']
                except Exception as e:
                    print(f"Error in QA model: {e}")
                    response_text = self._get_simple_response(query, context)
            else:
                response_text = self._get_simple_response(query, context)

            interaction = ChatbotInteraction.objects.create(
                user=request.user,
                query=query,
                response=response_text,
                context={'context': context}
            )

            return Response({
                'response': response_text,
                'interaction_id': interaction.id
            })
            
        except Exception as e:
            print(f"Error in chatbot ask: {e}")
            return Response({
                'error': 'An error occurred while processing your request'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def history(self, request):
        try:
            interactions = ChatbotInteraction.objects.filter(
                user=request.user
            ).order_by('-timestamp')[:20]
            
            history = []
            for interaction in interactions:
                history.append({
                    'id': interaction.id,
                    'query': interaction.query,
                    'response': interaction.response,
                    'timestamp': interaction.timestamp.isoformat()
                })
            
            return Response({
                'history': history
            })
            
        except Exception as e:
            print(f"Error getting chat history: {e}")
            return Response({
                'error': 'An error occurred while retrieving chat history'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _get_relevant_context(self, query):
        from django.db.models import Q
        
        query_words = query.split()
        
        publications = Publication.objects.filter(
            Q(title__icontains=query) | 
            Q(content__icontains=query) | 
            Q(domain__icontains=query) |
            Q(tags__icontains=query)
        )
        
        for word in query_words:
            if len(word) > 2:
                publications = publications | Publication.objects.filter(
                    Q(title__icontains=word) | 
                    Q(content__icontains=word) | 
                    Q(domain__icontains=word)
                )
        
        publications = publications.distinct()[:3]
        
        documents = Document.objects.filter(
            Q(title__icontains=query) | 
            Q(content__icontains=query)
        )
        
        for word in query_words:
            if len(word) > 2:
                documents = documents | Document.objects.filter(
                    Q(title__icontains=word) | 
                    Q(content__icontains=word)
                )
        
        documents = documents.distinct()[:2]
        
        context_parts = []
        
        if publications:
            context_parts.append("Publications pertinentes:")
            for pub in publications:
                content_preview = pub.content[:150] + "..." if len(pub.content) > 150 else pub.content
                context_parts.append(f"- {pub.title} (Domaine: {pub.domain}): {content_preview}")
        
        if documents:
            context_parts.append("Documents pertinents:")
            for doc in documents:
                content_preview = doc.content[:150] + "..." if len(doc.content) > 150 else doc.content
                context_parts.append(f"- {doc.title}: {content_preview}")
        
        if not context_parts:
            return "Aucun document spécifique trouvé pour votre recherche. Essayez avec d'autres mots-clés ou téléchargez des documents pertinents."
        
        return " ".join(context_parts)

class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        tag = request.query_params.get('tag', '')
        domain = request.query_params.get('domain', '')
        author = request.query_params.get('author', '')
        date = request.query_params.get('date', '')

        documents = Document.objects.all()

        if query:
            documents = documents.filter(
                models.Q(title__icontains=query) |
                models.Q(content__icontains=query)
            )

        if tag:
            # Si le modèle Document a un champ 'tags' qui est un CharField ou TextField, nous pouvons utiliser icontains
            # Si c'est une relation ManyToMany, alors il faut utiliser: documents = documents.filter(tags__name__icontains=tag)
            documents = documents.filter(tags__icontains=tag)

        if domain:
            documents = documents.filter(domain__icontains=domain)

        if author:
            documents = documents.filter(author__icontains=author)

        if date:
            # Supposons que le champ date est un DateField, alors nous pouvons filtrer par égalité
            # Mais attention, le format de date doit correspondre (YYYY-MM-DD)
            documents = documents.filter(date=date)

        serializer = self.get_serializer(documents, many=True)
        return Response(serializer.data)
class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Permission personnalisée pour autoriser seulement le propriétaire à modifier/supprimer
    """
    def has_object_permission(self, request, view, obj):
        # Les méthodes SAFE (GET, HEAD, OPTIONS) sont autorisées pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # L'écriture (PUT, PATCH, DELETE) n'est autorisée qu'au propriétaire
        return obj.author == request.user