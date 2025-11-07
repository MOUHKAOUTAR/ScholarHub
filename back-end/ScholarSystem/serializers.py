from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Publication, ChatMessage, ChatbotInteraction, Document


from django.contrib.auth import get_user_model

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'password2']
        extra_kwargs = {
            'email': {'required': True},
            'username': {'required': True}
        }

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        
        # Vérifier si l'email existe déjà
        if User.objects.filter(email=attrs['email']).exists():
            raise serializers.ValidationError({"email": "This email is already registered."})
            
        # Vérifier si le username existe déjà
        if User.objects.filter(username=attrs['username']).exists():
            raise serializers.ValidationError({"username": "This username is already taken."})
            
        return attrs

    def create(self, validated_data):
        # Retirer password2 des données validées
        validated_data.pop('password2')
        
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )
        
        return user

# Le reste de votre code reste inchangé
class CustomTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        return token
   

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']

class PublicationSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    tags = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        allow_empty=True
    )
    is_owner = serializers.SerializerMethodField()
    
    class Meta:
        model = Publication
        fields = [
            'id',
            'title',
            'content',
            'domain',
            'author',
            'author_name',
            'created_at',
            'updated_at',
            'tags',
            'likes',
            'dislikes',
            'comments',
            'document',
            'cover_image',
            'is_owner'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'author', 'likes', 'dislikes', 'comments']
    
    def get_is_owner(self, obj):
        """
        Détermine si l'utilisateur actuel est le propriétaire de la publication
        """
        request = self.context.get('request')
        
        # Si pas de request dans le context, retourner False
        if not request:
            return False
        
        # Si l'utilisateur n'est pas authentifié, retourner False
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Si la publication n'a pas d'auteur, retourner False
        if not obj.author:
            return False
        
        # Vérifier si l'utilisateur actuel est l'auteur
        return obj.author.id == request.user.id
    
    def create(self, validated_data):
        # L'auteur est automatiquement assigné dans la vue
        return super().create(validated_data)
class ChatMessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    receiver = UserSerializer(read_only=True)
    
    class Meta:
        model = ChatMessage
        fields = '__all__'
        read_only_fields = ('sender', 'timestamp')

class ChatbotInteractionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = ChatbotInteraction
        fields = '__all__'
        read_only_fields = ('user', 'timestamp')

class DocumentSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)
    
    class Meta:
        model = Document
        fields = '__all__'
        read_only_fields = ('uploaded_by', 'uploaded_at')
        