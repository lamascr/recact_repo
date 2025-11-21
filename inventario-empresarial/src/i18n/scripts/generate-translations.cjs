#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Idiomas y sus configuraciones
const languages = {
  pt: {
    name: 'Português',
    nativeName: 'Português',
    flag: '🇵🇹',
    filename: 'pt.json'
  },
  zh: {
    name: '中文',
    nativeName: '中文',
    flag: '🇨🇳',
    filename: 'zh.json'
  },
  ja: {
    name: '日本語',
    nativeName: '日本語',
    flag: '🇯🇵',
    filename: 'ja.json'
  },
  ar: {
    name: 'العربية',
    nativeName: 'العربية',
    flag: '🇸🇦',
    filename: 'ar.json'
  },
  ru: {
    name: 'Русский',
    nativeName: 'Русский',
    flag: '🇷🇺',
    filename: 'ru.json'
  }
};

// Traducciones base en español
const baseTranslations = {
  "app": {
    "title": "Sistema de Inventario de Válvulas",
    "description": "Sistema completo de gestión de inventario empresarial para válvulas industriales"
  },
  "common": {
    "welcome": "Bienvenido",
    "login": "Iniciar sesión",
    "logout": "Cerrar sesión",
    "save": "Guardar",
    "cancel": "Cancelar",
    "edit": "Editar",
    "delete": "Eliminar",
    "add": "Agregar",
    "search": "Buscar",
    "filter": "Filtrar",
    "sort": "Ordenar",
    "loading": "Cargando...",
    "error": "Error",
    "success": "Éxito",
    "warning": "Advertencia",
    "info": "Información",
    "confirm": "Confirmar",
    "back": "Volver",
    "next": "Siguiente",
    "previous": "Anterior",
    "close": "Cerrar",
    "yes": "Sí",
    "no": "No",
    "ok": "Aceptar",
    "home": "Inicio",
    "settings": "Configuración",
    "profile": "Perfil",
    "help": "Ayuda",
    "about": "Acerca de",
    "contact": "Contacto",
    "privacy": "Privacidad",
    "terms": "Términos"
  }
};

// Función para crear traducciones básicas (placeholder)
function createBasicTranslations(lang) {
  const basic = JSON.parse(JSON.stringify(baseTranslations));
  
  // Traducciones básicas automáticas
  basic.common.welcome = getTranslation('welcome', lang);
  basic.common.login = getTranslation('login', lang);
  basic.common.logout = getTranslation('logout', lang);
  basic.common.save = getTranslation('save', lang);
  basic.common.cancel = getTranslation('cancel', lang);
  basic.common.edit = getTranslation('edit', lang);
  basic.common.delete = getTranslation('delete', lang);
  basic.common.add = getTranslation('add', lang);
  basic.common.search = getTranslation('search', lang);
  basic.common.filter = getTranslation('filter', lang);
  basic.common.sort = getTranslation('sort', lang);
  basic.common.loading = getTranslation('loading', lang);
  basic.common.error = getTranslation('error', lang);
  basic.common.success = getTranslation('success', lang);
  basic.common.warning = getTranslation('warning', lang);
  basic.common.info = getTranslation('info', lang);
  basic.common.confirm = getTranslation('confirm', lang);
  basic.common.back = getTranslation('back', lang);
  basic.common.next = getTranslation('next', lang);
  basic.common.previous = getTranslation('previous', lang);
  basic.common.close = getTranslation('close', lang);
  basic.common.yes = getTranslation('yes', lang);
  basic.common.no = getTranslation('no', lang);
  basic.common.ok = getTranslation('ok', lang);
  basic.common.home = getTranslation('home', lang);
  basic.common.settings = getTranslation('settings', lang);
  basic.common.profile = getTranslation('profile', lang);
  basic.common.help = getTranslation('help', lang);
  basic.common.about = getTranslation('about', lang);
  basic.common.contact = getTranslation('contact', lang);
  basic.common.privacy = getTranslation('privacy', lang);
  basic.common.terms = getTranslation('terms', lang);

  return basic;
}

// Función para obtener traducciones básicas
function getTranslation(key, lang) {
  const translations = {
    pt: {
      welcome: 'Bem-vindo',
      login: 'Entrar',
      logout: 'Sair',
      save: 'Salvar',
      cancel: 'Cancelar',
      edit: 'Editar',
      delete: 'Eliminar',
      add: 'Adicionar',
      search: 'Buscar',
      filter: 'Filtrar',
      sort: 'Ordenar',
      loading: 'Carregando...',
      error: 'Erro',
      success: 'Sucesso',
      warning: 'Aviso',
      info: 'Informação',
      confirm: 'Confirmar',
      back: 'Voltar',
      next: 'Próximo',
      previous: 'Anterior',
      close: 'Fechar',
      yes: 'Sim',
      no: 'Não',
      ok: 'OK',
      home: 'Início',
      settings: 'Configurações',
      profile: 'Perfil',
      help: 'Ajuda',
      about: 'Sobre',
      contact: 'Contato',
      privacy: 'Privacidade',
      terms: 'Termos'
    },
    zh: {
      welcome: '欢迎',
      login: '登录',
      logout: '登出',
      save: '保存',
      cancel: '取消',
      edit: '编辑',
      delete: '删除',
      add: '添加',
      search: '搜索',
      filter: '筛选',
      sort: '排序',
      loading: '加载中...',
      error: '错误',
      success: '成功',
      warning: '警告',
      info: '信息',
      confirm: '确认',
      back: '返回',
      next: '下一页',
      previous: '上一页',
      close: '关闭',
      yes: '是',
      no: '否',
      ok: '确定',
      home: '首页',
      settings: '设置',
      profile: '个人资料',
      help: '帮助',
      about: '关于',
      contact: '联系',
      privacy: '隐私',
      terms: '条款'
    },
    ja: {
      welcome: 'ようこそ',
      login: 'ログイン',
      logout: 'ログアウト',
      save: '保存',
      cancel: 'キャンセル',
      edit: '編集',
      delete: '削除',
      add: '追加',
      search: '検索',
      filter: 'フィルター',
      sort: '並び替え',
      loading: '読み込み中...',
      error: 'エラー',
      success: '成功',
      warning: '警告',
      info: '情報',
      confirm: '確認',
      back: '戻る',
      next: '次へ',
      previous: '前へ',
      close: '閉じる',
      yes: 'はい',
      no: 'いいえ',
      ok: 'OK',
      home: 'ホーム',
      settings: '設定',
      profile: 'プロフィール',
      help: 'ヘルプ',
      about: 'について',
      contact: 'お問い合わせ',
      privacy: 'プライバシー',
      terms: '利用規約'
    },
    ar: {
      welcome: 'مرحباً',
      login: 'تسجيل الدخول',
      logout: 'تسجيل الخروج',
      save: 'حفظ',
      cancel: 'إلغاء',
      edit: 'تحرير',
      delete: 'حذف',
      add: 'إضافة',
      search: 'بحث',
      filter: 'تصفية',
      sort: 'ترتيب',
      loading: 'جاري التحميل...',
      error: 'خطأ',
      success: 'نجح',
      warning: 'تحذير',
      info: 'معلومات',
      confirm: 'تأكيد',
      back: 'رجوع',
      next: 'التالي',
      previous: 'السابق',
      close: 'إغلاق',
      yes: 'نعم',
      no: 'لا',
      ok: 'موافق',
      home: 'الرئيسية',
      settings: 'الإعدادات',
      profile: 'الملف الشخصي',
      help: 'مساعدة',
      about: 'حول',
      contact: 'اتصال',
      privacy: 'الخصوصية',
      terms: 'الشروط'
    },
    ru: {
      welcome: 'Добро пожаловать',
      login: 'Войти',
      logout: 'Выйти',
      save: 'Сохранить',
      cancel: 'Отмена',
      edit: 'Редактировать',
      delete: 'Удалить',
      add: 'Добавить',
      search: 'Поиск',
      filter: 'Фильтр',
      sort: 'Сортировка',
      loading: 'Загрузка...',
      error: 'Ошибка',
      success: 'Успех',
      warning: 'Предупреждение',
      info: 'Информация',
      confirm: 'Подтвердить',
      back: 'Назад',
      next: 'Далее',
      previous: 'Предыдущий',
      close: 'Закрыть',
      yes: 'Да',
      no: 'Нет',
      ok: 'OK',
      home: 'Главная',
      settings: 'Настройки',
      profile: 'Профиль',
      help: 'Помощь',
      about: 'О программе',
      contact: 'Контакты',
      privacy: 'Конфиденциальность',
      terms: 'Условия'
    }
  };

  return translations[lang]?.[key] || baseTranslations.common[key];
}

// Función principal
function generateTranslations() {
  const baseDir = path.join(__dirname, '..', 'locales');
  
  Object.entries(languages).forEach(([langCode, langInfo]) => {
    const dirPath = path.join(baseDir, langCode);
    const filePath = path.join(dirPath, 'common.json');
    
    console.log(`Generando traducciones para ${langInfo.name} (${langCode})...`);
    
    // Crear directorio si no existe
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    // Generar traducciones básicas
    const translations = createBasicTranslations(langCode);
    
    // Escribir archivo
    fs.writeFileSync(filePath, JSON.stringify(translations, null, 2), 'utf8');
    
    console.log(`✓ Creado: ${filePath}`);
  });
  
  console.log('\n✅ Generación de traducciones completada!');
  console.log('\nLos siguientes archivos necesitan traducciones manuales:');
  Object.entries(languages).forEach(([langCode, langInfo]) => {
    console.log(`- ${langCode}/common.json (traducir desde español base)`);
  });
}

// Ejecutar
if (require.main === module) {
  generateTranslations();
}

module.exports = { generateTranslations, createBasicTranslations, getTranslation };