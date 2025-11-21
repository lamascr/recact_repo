// Script para generar archivos de navegación para todos los idiomas
const fs = require('fs');
const path = require('path');

// Leer archivo base en inglés
const baseContent = {
  "dashboard": "Dashboard",
  "inventory": "Inventory",
  "valves": "Valves",
  "analytics": "Analytics",
  "reports": "Reports",
  "users": "Users",
  "system": "System",
  "help": "Help",
  "documentation": "Documentation",
  "mainMenu": "Main Menu",
  "navigation": "Navigation",
  "menu": "Menu",
  "sidebar": "Sidebar",
  "header": "Header",
  "footer": "Footer",
  "breadcrumbs": "Breadcrumbs",
  "tabNavigation": "Tab Navigation",
  "previousPage": "Previous Page",
  "nextPage": "Next Page",
  "goToHome": "Go to Home",
  "backToMain": "Back to Main",
  "quickActions": "Quick Actions",
  "shortcuts": "Shortcuts",
  "keyboardShortcuts": "Keyboard Shortcuts",
  "userMenu": "User Menu",
  "profileMenu": "Profile Menu",
  "settingsMenu": "Settings Menu",
  "notifications": "Notifications",
  "alerts": "Alerts",
  "messages": "Messages",
  "inbox": "Inbox",
  "sent": "Sent",
  "drafts": "Drafts",
  "trash": "Trash",
  "spam": "Spam",
  "archive": "Archive",
  "favorites": "Favorites",
  "bookmarks": "Bookmarks",
  "history": "History",
  "recent": "Recent",
  "lastVisited": "Last Visited",
  "mostVisited": "Most Visited",
  "leastVisited": "Least Visited",
  "trending": "Trending",
  "popular": "Popular",
  "recommended": "Recommended",
  "suggested": "Suggested",
  "related": "Related",
  "similar": "Similar",
  "connected": "Connected",
  "linked": "Linked",
  "attached": "Attached",
  "referenced": "Referenced",
  "searchResults": "Search Results",
  "advancedSearch": "Advanced Search",
  "quickSearch": "Quick Search",
  "searchFilters": "Search Filters",
  "clearFilters": "Clear Filters",
  "applyFilters": "Apply Filters",
  "sortBy": "Sort by",
  "sortOptions": "Sort Options",
  "ascending": "Ascending",
  "descending": "Descending",
  "newestFirst": "Newest First",
  "oldestFirst": "Oldest First",
  "alphabetical": "Alphabetical",
  "byDate": "By Date",
  "bySize": "By Size",
  "byType": "By Type",
  "byCategory": "By Category",
  "byStatus": "By Status",
  "byPriority": "By Priority",
  "byImportance": "By Importance",
  "byRelevance": "By Relevance",
  "byPopularity": "By Popularity",
  "customSort": "Custom Sort"
};

// Traducciones básicas para diferentes idiomas
const translations = {
  it: {
    "dashboard": "Pannello",
    "inventory": "Inventario", 
    "valves": "Valvole",
    "analytics": "Analisi",
    "reports": "Rapporti",
    "users": "Utenti",
    "system": "Sistema",
    "help": "Aiuto",
    "documentation": "Documentazione",
    "mainMenu": "Menu Principale",
    "navigation": "Navigazione",
    "menu": "Menu",
    "sidebar": "Barra Laterale",
    "header": "Intestazione",
    "footer": "Piè di Pagina",
    "breadcrumbs": "Breadcrumb",
    "tabNavigation": "Navigazione a Schede",
    "previousPage": "Pagina Precedente",
    "nextPage": "Pagina Successiva",
    "goToHome": "Vai alla Home",
    "backToMain": "Torna al Principale"
  },
  pt: {
    "dashboard": "Painel",
    "inventory": "Inventário",
    "valves": "Válvulas", 
    "analytics": "Análises",
    "reports": "Relatórios",
    "users": "Usuários",
    "system": "Sistema",
    "help": "Ajuda",
    "documentation": "Documentação",
    "mainMenu": "Menu Principal",
    "navigation": "Navegação",
    "menu": "Menu",
    "sidebar": "Barra Lateral",
    "header": "Cabeçalho",
    "footer": "Rodapé",
    "breadcrumbs": "Navegação Hierárquica",
    "tabNavigation": "Navegação por Abas",
    "previousPage": "Página Anterior",
    "nextPage": "Próxima Página",
    "goToHome": "Ir para Home",
    "backToMain": "Voltar ao Principal"
  }
};

// Función para crear archivos de navegación
function createNavigationFiles() {
  const localesPath = path.join(__dirname, '../locales');
  const languages = ['it', 'pt', 'zh', 'ja', 'ar', 'ru'];
  
  languages.forEach(lang => {
    const langPath = path.join(localesPath, lang);
    
    // Si el directorio existe, crear el archivo
    if (fs.existsSync(langPath)) {
      const filePath = path.join(langPath, 'navigation.json');
      
      // Usar traducciones específicas si existen, sino usar contenido base
      const content = translations[lang] || baseContent;
      
      fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf8');
      console.log(`✅ Created navigation.json for ${lang}`);
    }
  });
}

createNavigationFiles();