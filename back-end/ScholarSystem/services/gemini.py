# services/gemini.py
import requests
import os
import json
from typing import Dict, List, Optional

API_KEY = os.getenv("GEMINI_API_KEY")

# Questions prédéfinies que les utilisateurs peuvent poser
PREDEFINED_QUESTIONS = {
    "research_help": {
        "title": "Aide à la recherche",
        "questions": [
            "Comment structurer une revue de littérature ?",
            "Quelles sont les meilleures pratiques pour la rédaction académique ?",
            "Comment identifier les lacunes dans la recherche existante ?",
            "Quels sont les critères pour évaluer la qualité d'un article scientifique ?"
        ]
    },
    "writing_assistance": {
        "title": "Assistance à l'écriture",
        "questions": [
            "Comment améliorer la clarté de mes écrits académiques ?",
            "Quels sont les éléments essentiels d'un abstract ?",
            "Comment rédiger une introduction captivante ?",
            "Comment structurer une conclusion efficace ?"
        ]
    },
    "methodology": {
        "title": "Méthodologie",
        "questions": [
            "Quelle méthode de recherche choisir pour mon étude ?",
            "Comment concevoir un questionnaire de recherche ?",
            "Quels sont les avantages et inconvénients des méthodes qualitatives vs quantitatives ?",
            "Comment analyser mes données de recherche ?"
        ]
    },
    "publication": {
        "title": "Publication",
        "questions": [
            "Comment choisir le bon journal pour publier ?",
            "Quels sont les critères d'acceptation d'un article ?",
            "Comment répondre aux commentaires des reviewers ?",
            "Comment optimiser mes chances de publication ?"
        ]
    },
    "general": {
        "title": "Questions générales",
        "questions": [
            "Comment gérer mon temps de recherche efficacement ?",
            "Quels outils utiliser pour la gestion bibliographique ?",
            "Comment collaborer efficacement avec d'autres chercheurs ?",
            "Comment rester à jour dans mon domaine de recherche ?"
        ]
    }
}

def call_gemini_api(prompt, context="", question_type="general"):
    """
    Appelle l'API Gemini avec un prompt et un contexte
    
    Args:
        prompt (str): La question de l'utilisateur
        context (str): Contexte supplémentaire (publications, documents, etc.)
        question_type (str): Type de question (research_help, writing_assistance, etc.)
    
    Returns:
        str: Réponse de Gemini
    """
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"

    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }

    # Construire le prompt avec le contexte et le type de question
    system_prompt = f"""
    Tu es un assistant académique spécialisé dans l'aide aux chercheurs et étudiants.
    Type de question: {question_type}
    
    Contexte fourni: {context}
    
    Réponds de manière claire, structurée et utile. Si le contexte fourni est pertinent, utilise-le dans ta réponse.
    """

    data = {
        "contents": [{
            "parts": [{"text": f"{system_prompt}\n\nQuestion: {prompt}"}]
        }]
    }

    try:
        response = requests.post(url, headers=headers, json=data, timeout=30)
        if response.status_code == 200:
            content = response.json()
            try:
                return content['candidates'][0]['content']['parts'][0]['text']
            except Exception as e:
                return f"Erreur dans le format de la réponse Gemini: {str(e)}"
        else:
            return f"Erreur Gemini: {response.status_code} - {response.text}"
    except requests.exceptions.RequestException as e:
        return f"Erreur de connexion: {str(e)}"

def get_predefined_questions() -> Dict:
    """
    Retourne toutes les questions prédéfinies organisées par catégorie
    
    Returns:
        Dict: Questions prédéfinies organisées par catégorie
    """
    return PREDEFINED_QUESTIONS

def get_questions_by_category(category: str) -> Optional[List[str]]:
    """
    Retourne les questions d'une catégorie spécifique
    
    Args:
        category (str): Catégorie de questions
    
    Returns:
        Optional[List[str]]: Liste des questions de la catégorie
    """
    if category in PREDEFINED_QUESTIONS:
        return PREDEFINED_QUESTIONS[category]["questions"]
    return None

def get_categories() -> List[Dict]:
    """
    Retourne la liste des catégories disponibles
    
    Returns:
        List[Dict]: Liste des catégories avec titre et nombre de questions
    """
    categories = []
    for key, value in PREDEFINED_QUESTIONS.items():
        categories.append({
            "id": key,
            "title": value["title"],
            "question_count": len(value["questions"])
        })
    return categories
