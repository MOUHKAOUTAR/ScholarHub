import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ChatService } from '../../services/chat.service';
import { PublicationService } from '../../services/publication.service';

interface ChatMessage {
  id: number;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface QuestionCategory {
  id: string;
  name: string;
  icon: string;
}

interface QuickQuestion {
  id: string;
  category: string;
  title: string;
  question: string;
  icon: string;
}

interface KnowledgeBase {
  keywords: string[];
  response: string;
  category: string;
}

@Component({
  standalone: true,
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  imports: [FormsModule, CommonModule, RouterModule],
})
export class HomeComponent implements OnInit {
  searchTerm: string = '';

  // Chatbot properties
  chatMessages: ChatMessage[] = [];
  newChatMessage: string = '';
  isChatLoading: boolean = false;
  isChatOpen: boolean = false;
  publications: any[] = [];
  
  // Quick questions properties
  showQuickQuestions: boolean = true;
  questionCategories: QuestionCategory[] = [
    { id: 'all', name: 'All', icon: '📚' },
    { id: 'general', name: 'General', icon: '❓' },
    { id: 'account', name: 'Account', icon: '👤' },
    { id: 'research', name: 'Research', icon: '🔍' },
    { id: 'publications', name: 'Publications', icon: '📄' },
    { id: 'collaboration', name: 'Collaboration', icon: '🤝' },
    { id: 'technical', name: 'Technical', icon: '⚙️' },
    { id: 'pricing', name: 'Pricing', icon: '💰' }
  ];
  selectedCategory: string = 'all';
  
  quickQuestions: QuickQuestion[] = [
    // General Questions
    {
      id: '1',
      category: 'general',
      title: 'What is ScholarSystem?',
      question: 'What is ScholarSystem and how does it work?',
      icon: '❓'
    },
    {
      id: '2',
      category: 'general',
      title: 'Research fields',
      question: 'What research fields are available on the platform?',
      icon: '🎯'
    },
    
    // Account Questions
    {
      id: '3',
      category: 'account',
      title: 'Create an account',
      question: 'How to create an account on ScholarSystem?',
      icon: '✍️'
    },
    {
      id: '4',
      category: 'account',
      title: 'Researcher profile',
      question: 'How to set up my researcher profile?',
      icon: '👤'
    },
    
    // Research Questions
    {
      id: '5',
      category: 'research',
      title: 'Advanced search',
      question: 'How to use advanced search to find publications?',
      icon: '🔎'
    },
    {
      id: '6',
      category: 'research',
      title: 'AI publications',
      question: 'I\'m looking for recent publications in artificial intelligence',
      icon: '🤖'
    },
    {
      id: '7',
      category: 'research',
      title: 'Filter results',
      question: 'How to filter search results by date and field?',
      icon: '🎛️'
    },
    
    // Publications Questions
    {
      id: '8',
      category: 'publications',
      title: 'Publish my research',
      question: 'How to publish my research work on ScholarSystem?',
      icon: '📝'
    },
    {
      id: '9',
      category: 'publications',
      title: 'Publication formats',
      question: 'What file formats are accepted for publications?',
      icon: '📄'
    },
    {
      id: '10',
      category: 'publications',
      title: 'Publication visibility',
      question: 'How to manage the visibility of my publications?',
      icon: '👁️'
    },
    
    // Collaboration Questions
    {
      id: '11',
      category: 'collaboration',
      title: 'Collaborate with others',
      question: 'How to collaborate with other researchers?',
      icon: '🤝'
    },
    {
      id: '12',
      category: 'collaboration',
      title: 'Create a team',
      question: 'How to create a research team?',
      icon: '👥'
    },
    
    // Technical Questions
    {
      id: '13',
      category: 'technical',
      title: 'AI Assistant',
      question: 'How does the AI research assistant work?',
      icon: '🤖'
    },
    {
      id: '14',
      category: 'technical',
      title: 'Data security',
      question: 'How is my data protected?',
      icon: '🔒'
    },
    
    // Pricing Questions
    {
      id: '15',
      category: 'pricing',
      title: 'Pricing plans',
      question: 'What are the different pricing plans available?',
      icon: '💰'
    },
    {
      id: '16',
      category: 'pricing',
      title: 'Free features',
      question: 'What can I do with the free account?',
      icon: '🆓'
    }
  ];

  // Knowledge base for automatic responses
  private knowledgeBase: KnowledgeBase[] = [
    // General
    {
      keywords: ['what is', 'definition', 'introduction', 'scholarsystem', 'what\'s this'],
      category: 'general',
      response: '🎓 **ScholarSystem** is a comprehensive academic platform that allows researchers to:\n\n✅ Publish and share their research\n✅ Discover scientific publications\n✅ Collaborate with other researchers\n✅ Use AI to facilitate their research\n\nOur mission is to democratize access to scientific knowledge!'
    },
    {
      keywords: ['field', 'discipline', 'category', 'specialty', 'theme'],
      category: 'general',
      response: '📚 **Available fields on ScholarSystem:**\n\n🔬 Science and Technology\n💊 Medicine and Health\n🤖 Artificial Intelligence\n🧬 Biology and Chemistry\n💼 Economic Sciences\n📊 Social Sciences\n🎨 Arts and Humanities\n⚖️ Law and Political Sciences\n\nAnd many more!'
    },
    
    // Account
    {
      keywords: ['create account', 'sign up', 'register', 'new account'],
      category: 'account',
      response: '✍️ **Create an account on ScholarSystem:**\n\n1️⃣ Click "Start Free" at the top right\n2️⃣ Fill out the form with your information\n3️⃣ Validate your email\n4️⃣ Set up your researcher profile\n\n💡 It\'s free and takes only 2 minutes!'
    },
    {
      keywords: ['profile', 'setup', 'settings', 'edit profile', 'bio'],
      category: 'account',
      response: '👤 **Set up your profile:**\n\n✏️ Add your academic information\n🎓 List your areas of expertise\n📄 Import your existing publications\n🔗 Connect your academic social networks\n🖼️ Add a professional photo\n\nA complete profile increases your visibility by 300%!'
    },
    {
      keywords: ['login', 'sign in', 'connect', 'password', 'username'],
      category: 'account',
      response: '🔐 **Log in to ScholarSystem:**\n\n1️⃣ Click "Login" at the top right\n2️⃣ Enter your email and password\n3️⃣ Check "Remember me" (optional)\n\n🔑 Forgot password? Click "Forgot password" to reset it.'
    },
    
    // Research
    {
      keywords: ['search', 'find', 'research', 'publications'],
      category: 'research',
      response: '🔍 **Search for publications:**\n\n📝 Use the search bar at the top\n🎯 Filter by field, date, author\n⭐ Sort by relevance or citations\n💾 Save your favorite searches\n\n💡 Tip: Use quotes for exact search!'
    },
    {
      keywords: ['advanced search', 'filters', 'refine', 'criteria'],
      category: 'research',
      response: '🎛️ **Advanced Search:**\n\n🔍 Available filters:\n• By research field\n• By publication date\n• By author or institution\n• By citation count\n• By document type\n\n💡 Combine multiple filters for precise results!'
    },
    {
      keywords: ['artificial intelligence', 'ai', 'machine learning', 'deep learning'],
      category: 'research',
      response: '🤖 **AI and Machine Learning Publications:**\n\nHere\'s how to find the best resources:\n\n1️⃣ Use keywords: "AI", "ML", "Deep Learning"\n2️⃣ Filter by date for recent publications\n3️⃣ Check the most cited researchers\n4️⃣ Explore subfields: NLP, Computer Vision, etc.\n\n💡 Our AI can recommend relevant publications to you!'
    },
    
    // Publications
    {
      keywords: ['publish', 'submit', 'upload', 'article'],
      category: 'publications',
      response: '📝 **Publish on ScholarSystem:**\n\n1️⃣ Go to "My Publications"\n2️⃣ Click "New Publication"\n3️⃣ Fill in the metadata\n4️⃣ Upload your file (PDF, DOCX)\n5️⃣ Choose visibility\n6️⃣ Publish!\n\n✅ Automatic validation in less than 24h'
    },
    {
      keywords: ['format', 'pdf', 'docx', 'file', 'type'],
      category: 'publications',
      response: '📄 **Accepted formats:**\n\n✅ PDF (.pdf)\n✅ Word (.docx, .doc)\n✅ LaTeX (.tex)\n✅ Markdown (.md)\n\n📏 Maximum size: 50 MB\n\n💡 PDF is recommended for better compatibility'
    },
    {
      keywords: ['visibility', 'private', 'public', 'share', 'access'],
      category: 'publications',
      response: '👁️ **Manage visibility:**\n\n🌍 **Public**: Accessible to everyone\n👥 **Restricted**: Accessible to verified researchers\n🔒 **Private**: Accessible only to you and your collaborators\n🔗 **Shareable link**: Access via unique link\n\nYou can change visibility at any time!'
    },
    
    // Collaboration
    {
      keywords: ['collaborate', 'team', 'group', 'co-author', 'partner'],
      category: 'collaboration',
      response: '🤝 **Collaborate on ScholarSystem:**\n\n👥 Invite co-authors to your publications\n💬 Discuss via integrated messaging\n📊 Share data and analyses\n🔔 Receive real-time notifications\n\n💡 Pro plans offer advanced collaboration tools!'
    },
    {
      keywords: ['team', 'create group', 'laboratory'],
      category: 'collaboration',
      response: '👥 **Create a research team:**\n\n1️⃣ Go to "Teams"\n2️⃣ Click "New Team"\n3️⃣ Define name and description\n4️⃣ Invite members\n5️⃣ Assign roles (Admin, Editor, Reader)\n\n✨ Perfect for managing a laboratory or project!'
    },
    
    // Technical
    {
      keywords: ['ai assistant', 'chatbot', 'intelligence', 'help'],
      category: 'technical',
      response: '🤖 **ScholarSystem AI Assistant:**\n\n💡 Instant answers to your questions\n🔍 Relevant publication recommendations\n📊 Research trend analysis\n✍️ Help with writing summaries\n🔗 Suggestions for potential co-authors\n\nPowered by GPT-4 and advanced technologies!'
    },
    {
      keywords: ['security', 'protection', 'data', 'privacy', 'gdpr'],
      category: 'technical',
      response: '🔒 **Security and Privacy:**\n\n✅ SSL/TLS encryption\n✅ GDPR compliance\n✅ Two-factor authentication\n✅ Daily backup\n✅ Secure servers in Europe\n\nYour data is our absolute priority!'
    },
    
    // Pricing
    {
      keywords: ['price', 'cost', 'subscription', 'plan', 'free'],
      category: 'pricing',
      response: '💰 **Pricing Plans:**\n\n🆓 **Starter** - Free\n• Basic profile\n• 3 publications max\n• Limited AI\n\n💼 **Researcher Pro** - $9.99/month\n• Unlimited publications\n• Advanced AI\n• Collaboration\n• Analytics\n\n🏢 **Institution** - Custom\n• Unlimited teams\n• Dedicated support\n• API access'
    },
    {
      keywords: ['free', 'without paying', 'trial'],
      category: 'pricing',
      response: '🆓 **Free ScholarSystem Account:**\n\nWhat you can do for FREE:\n\n✅ Create a researcher profile\n✅ Publish up to 3 research papers\n✅ Search the entire database\n✅ Use AI (limited)\n✅ Collaborate with others\n\n💡 Ideal to start and test the platform!'
    },
    
    // Support
    {
      keywords: ['help', 'support', 'problem', 'bug', 'error', 'contact'],
      category: 'technical',
      response: '🆘 **Need help?**\n\n📧 Email: support@scholarsystem.com\n💬 Live chat: Available 24/7\n📚 Help center: docs.scholarsystem.com\n🎥 Video tutorials available\n\nAverage response time: 2 hours!'
    }
  ];

  get filteredQuestions(): QuickQuestion[] {
    if (this.selectedCategory === 'all') {
      return this.quickQuestions;
    }
    return this.quickQuestions.filter(q => q.category === this.selectedCategory);
  }

  constructor(
    private chatService: ChatService,
    private publicationService: PublicationService
  ) {}

  ngOnInit(): void {
    this.loadPublications();
    this.addWelcomeMessage();
  }

  search() {
    console.log('Search performed for:', this.searchTerm);
    if (this.searchTerm.trim()) {
      this.newChatMessage = this.searchTerm;
      this.sendChatMessage();
      this.searchTerm = '';
    }
  }

  loadPublications(): void {
    this.publicationService.getAll().subscribe({
      next: (data) => {
        this.publications = data;
      },
      error: (error) => {
        console.error('Error loading publications:', error);
      }
    });
  }

  addWelcomeMessage(): void {
    this.chatMessages.push({
      id: 1,
      content: '👋 Hello! I am your ScholarSystem assistant.\n\n💡 I can help you with:\n• Finding publications\n• Publishing your research\n• Setting up your account\n• Explaining features\n• And much more!\n\nChoose a quick question or ask me directly! 😊',
      isUser: false,
      timestamp: new Date()
    });
  }

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
    if (this.isChatOpen) {
      this.showQuickQuestions = true;
    }
  }

  sendChatMessage(): void {
    if (!this.newChatMessage.trim() || this.isChatLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      content: this.newChatMessage,
      isUser: true,
      timestamp: new Date()
    };
    this.chatMessages.push(userMessage);

    const userPrompt = this.newChatMessage.toLowerCase();
    this.newChatMessage = '';
    this.isChatLoading = true;
    this.showQuickQuestions = false;

    // First search in local knowledge base
    const localResponse = this.findLocalResponse(userPrompt);
    
    if (localResponse) {
      // Response found in knowledge base
      setTimeout(() => {
        const botMessage: ChatMessage = {
          id: Date.now() + 1,
          content: localResponse,
          isUser: false,
          timestamp: new Date()
        };
        this.chatMessages.push(botMessage);
        this.isChatLoading = false;
        this.scrollChatToBottom();
      }, 500); // Small delay to simulate processing
    } else {
      // Otherwise, use backend service
      this.chatService.guideToPublications(userPrompt, this.publications).subscribe({
        next: (response) => {
          const botMessage: ChatMessage = {
            id: Date.now() + 1,
            content: response.response || response.answer || 'I recommend exploring the different publication categories available.',
            isUser: false,
            timestamp: new Date()
          };
          this.chatMessages.push(botMessage);
          this.isChatLoading = false;
          this.scrollChatToBottom();
        },
        error: (error) => {
          console.error('Chat error:', error);
          const errorMessage: ChatMessage = {
            id: Date.now() + 1,
            content: '❌ Sorry, I\'m experiencing a technical issue.\n\n💡 You can:\n• Try again in a few moments\n• Use the search bar\n• Check our help center\n\nNeed urgent help? Contact support@scholarsystem.com',
            isUser: false,
            timestamp: new Date()
          };
          this.chatMessages.push(errorMessage);
          this.isChatLoading = false;
          this.scrollChatToBottom();
        }
      });
    }
  }

  /**
   * Find a response in the local knowledge base
   */
  private findLocalResponse(query: string): string | null {
    for (const knowledge of this.knowledgeBase) {
      for (const keyword of knowledge.keywords) {
        if (query.includes(keyword.toLowerCase())) {
          return knowledge.response;
        }
      }
    }
    return null;
  }

  private scrollChatToBottom(): void {
    setTimeout(() => {
      const chatContainer = document.getElementById('home-chat-messages');
      if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
      }
    }, 100);
  }

  showQuestionsPanel(): void {
    this.showQuickQuestions = !this.showQuickQuestions;
  }

  filterQuestionsByCategory(categoryId: string): void {
    this.selectedCategory = categoryId;
  }

  askQuickQuestion(question: string): void {
    this.newChatMessage = question;
    this.sendChatMessage();
    this.showQuickQuestions = false;
  }

  quickSuggestion(suggestion: string): void {
    this.newChatMessage = suggestion;
    this.sendChatMessage();
  }

  isAuthenticated(): boolean {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      return !!localStorage.getItem('access_token');
    }
    return false;
  }

  formatMessage(content: string): string {
    return content.replace(/\n/g, '<br>');
  }
}