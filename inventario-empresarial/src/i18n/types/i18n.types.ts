import type { SupportedLanguage } from './config';

// Tipos para namespace common
export interface CommonTranslations {
  app: {
    title: string;
    description: string;
  };
  common: {
    welcome: string;
    login: string;
    logout: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    add: string;
    search: string;
    filter: string;
    sort: string;
    loading: string;
    error: string;
    success: string;
    warning: string;
    info: string;
    confirm: string;
    back: string;
    next: string;
    previous: string;
    close: string;
    yes: string;
    no: string;
    ok: string;
    home: string;
    settings: string;
    profile: string;
    help: string;
    about: string;
    contact: string;
    privacy: string;
    terms: string;
  };
}

// Tipos para namespace navigation
export interface NavigationTranslations {
  navigation: {
    dashboard: string;
    inventory: string;
    reports: string;
    licenses: string;
    settings: string;
    mobile_count: string;
    home: string;
    main_menu: string;
    user_menu: string;
    quick_actions: string;
    navigation_help: string;
  };
}

// Tipos para namespace forms
export interface FormsTranslations {
  forms: {
    field_required: string;
    field_optional: string;
    enter_value: string;
    select_option: string;
    search_placeholder: string;
    upload_file: string;
    drag_drop: string;
    file_uploaded: string;
    upload_failed: string;
    form_validation_error: string;
    form_submit: string;
    form_reset: string;
    form_cancel: string;
    auto_save: string;
    form_saved: string;
    form_save_error: string;
    submit_success: string;
    submit_error: string;
    delete_confirmation: string;
    unsaved_changes: string;
    save_changes: string;
    discard_changes: string;
  };
}

// Tipos para namespace validation
export interface ValidationTranslations {
  validation: {
    required: string;
    email_invalid: string;
    password_min_length: string;
    password_strength_weak: string;
    password_strength_medium: string;
    password_strength_strong: string;
    number_only: string;
    positive_number: string;
    min_value: string;
    max_value: string;
    min_length: string;
    max_length: string;
    invalid_format: string;
    duplicate_value: string;
    invalid_date: string;
    future_date: string;
    past_date: string;
    invalid_url: string;
    invalid_phone: string;
    invalid_postal_code: string;
    field_mismatch: string;
  };
}

// Tipos para namespace ui
export interface UITranslations {
  ui: {
    button: string;
    select: string;
    dropdown: string;
    modal: string;
    dialog: string;
    tooltip: string;
    progress: string;
    tab: string;
    accordion: string;
    carousel: string;
    pagination: string;
    breadcrumb: string;
    badge: string;
    chip: string;
    avatar: string;
    icon: string;
    image: string;
    video: string;
    audio: string;
    map: string;
    chart: string;
    table: string;
    list: string;
    grid: string;
    stack: string;
    flex: string;
    sidebar: string;
    header: string;
    footer: string;
    content: string;
    sidebar_toggle: string;
    theme_toggle: string;
    language_toggle: string;
  };
}

// Tipos para namespace inventory
export interface InventoryTranslations {
  inventory: {
    title: string;
    products: string;
    add_product: string;
    edit_product: string;
    delete_product: string;
    product_name: string;
    product_code: string;
    category: string;
    stock: string;
    price: string;
    location: string;
    description: string;
    supplier: string;
    barcode: string;
    qr_code: string;
    sku: string;
    brand: string;
    model: string;
    version: string;
    serial_number: string;
    batch_number: string;
    manufacture_date: string;
    expiry_date: string;
    warranty: string;
    status: string;
    condition: string;
    available: string;
    reserved: string;
    out_of_stock: string;
    low_stock: string;
    overstock: string;
    product_image: string;
    product_documents: string;
    add_to_cart: string;
    remove_from_cart: string;
    update_stock: string;
    stock_movement: string;
    stock_adjustment: string;
    stock_in: string;
    stock_out: string;
    stock_transfer: string;
    stock_take: string;
    cycle_count: string;
    physical_inventory: string;
    inventory_value: string;
    stock_report: string;
    inventory_valuation: string;
    reorder_point: string;
    reorder_quantity: string;
    lead_time: string;
    safety_stock: string;
  };
}

// Tipos para namespace reports
export interface ReportsTranslations {
  reports: {
    title: string;
    generate: string;
    pdf: string;
    excel: string;
    csv: string;
    stock_report: string;
    movements_report: string;
    low_stock_alerts: string;
    export: string;
    download: string;
    view: string;
    print: string;
    share: string;
    email: string;
    schedule: string;
    report_type: string;
    date_range: string;
    custom_range: string;
    today: string;
    yesterday: string;
    last_week: string;
    last_month: string;
    last_quarter: string;
    last_year: string;
    this_year: string;
    all_time: string;
    summary: string;
    details: string;
    chart: string;
    table: string;
    filters: string;
    group_by: string;
    sort_by: string;
    report_generated: string;
    report_generation_failed: string;
    report_scheduled: string;
    scheduled_reports: string;
    report_templates: string;
    custom_report: string;
    report_builder: string;
  };
}

// Tipos para namespace settings
export interface SettingsTranslations {
  settings: {
    title: string;
    language: string;
    theme: string;
    dark_mode: string;
    light_mode: string;
    system: string;
    notifications: string;
    backup: string;
    security: string;
    preferences: string;
    appearance: string;
    accessibility: string;
    privacy: string;
    data_management: string;
    user_preferences: string;
    system_settings: string;
    application_settings: string;
    account_settings: string;
    profile_settings: string;
    organization_settings: string;
    warehouse_settings: string;
    integration_settings: string;
    api_settings: string;
    database_settings: string;
    email_settings: string;
    sms_settings: string;
    push_settings: string;
    sound_settings: string;
    display_settings: string;
    performance_settings: string;
    advanced_settings: string;
    reset_settings: string;
    import_settings: string;
    export_settings: string;
  };
}

// Tipos para namespace auth
export interface AuthTranslations {
  auth: {
    login_title: string;
    register_title: string;
    logout_title: string;
    email: string;
    password: string;
    confirm_password: string;
    remember_me: string;
    forgot_password: string;
    reset_password: string;
    change_password: string;
    current_password: string;
    new_password: string;
    login_success: string;
    login_error: string;
    logout_success: string;
    logout_error: string;
    register_success: string;
    register_error: string;
    password_reset_success: string;
    password_reset_error: string;
    password_change_success: string;
    password_change_error: string;
    invalid_credentials: string;
    session_expired: string;
    account_locked: string;
    too_many_attempts: string;
    email_verification_required: string;
    email_verification_sent: string;
    two_factor_required: string;
    two_factor_code: string;
    two_factor_setup: string;
    two_factor_backup_codes: string;
    single_sign_on: string;
    social_login: string;
    login_with_google: string;
    login_with_microsoft: string;
    login_with_github: string;
  };
}

// Tipos para namespace alerts
export interface AlertsTranslations {
  alerts: {
    product_added: string;
    product_updated: string;
    product_deleted: string;
    low_stock: string;
    out_of_stock: string;
    stock_critical: string;
    reorder_needed: string;
    product_expired: string;
    product_expiring: string;
    warranty_expiring: string;
    maintenance_due: string;
    inspection_due: string;
    calibration_due: string;
    data_sync: string;
    data_backup: string;
    system_update: string;
    security_alert: string;
    network_error: string;
    connection_restored: string;
    data_saved: string;
    data_deleted: string;
    operation_success: string;
    operation_failed: string;
    permission_denied: string;
    access_restricted: string;
    session_warning: string;
    inactivity_timeout: string;
  };
}

// Tipos para namespace units
export interface UnitsTranslations {
  units: {
    pcs: string;
    kg: string;
    g: string;
    tons: string;
    m: string;
    cm: string;
    mm: string;
    km: string;
    inches: string;
    feet: string;
    yards: string;
    miles: string;
    liters: string;
    ml: string;
    gallons: string;
    quarts: string;
    pints: string;
    cups: string;
    fl_oz: string;
    units: string;
    boxes: string;
    cartons: string;
    pallets: string;
    containers: string;
    packs: string;
    bundles: string;
    rolls: string;
    sheets: string;
    pieces: string;
    items: string;
    pieces_short: string;
    kg_short: string;
    g_short: string;
    tons_short: string;
    m_short: string;
    cm_short: string;
    mm_short: string;
    km_short: string;
    liters_short: string;
    ml_short: string;
    gallons_short: string;
    quart_short: string;
    pint_short: string;
  };
}

// Tipos para namespace dashboard
export interface DashboardTranslations {
  dashboard: {
    welcome_back: string;
    overview: string;
    quick_stats: string;
    recent_activity: string;
    notifications: string;
    alerts: string;
    tasks: string;
    calendar: string;
    weather: string;
    news: string;
    analytics: string;
    trends: string;
    performance: string;
    efficiency: string;
    productivity: string;
    quality: string;
    customer_satisfaction: string;
    sales: string;
    revenue: string;
    profit: string;
    growth: string;
    kpi: string;
    metrics: string;
    indicators: string;
    dashboard_customization: string;
    widget_settings: string;
    layout: string;
    theme: string;
    refresh: string;
    fullscreen: string;
    export: string;
    print: string;
    share: string;
  };
}

// Tipos para namespace mobile
export interface MobileTranslations {
  mobile: {
    app_name: string;
    offline_mode: string;
    sync_status: string;
    last_sync: string;
    sync_now: string;
    sync_pending: string;
    sync_error: string;
    camera: string;
    barcode_scanner: string;
    qr_scanner: string;
    photo: string;
    gallery: string;
    file_upload: string;
    voice_input: string;
    speech_to_text: string;
    text_to_speech: string;
    haptic_feedback: string;
    vibration: string;
    sound: string;
    brightness: string;
    volume: string;
    orientation: string;
    portrait: string;
    landscape: string;
    fullscreen: string;
    pull_to_refresh: string;
    infinite_scroll: string;
    loading_more: string;
    no_more_data: string;
    touch_gesture: string;
    swipe_left: string;
    swipe_right: string;
    swipe_up: string;
    swipe_down: string;
    tap: string;
    long_press: string;
    pinch: string;
    zoom: string;
    pan: string;
  };
}

// Tipos para namespace errors
export interface ErrorsTranslations {
  errors: {
    general_error: string;
    unexpected_error: string;
    network_error: string;
    server_error: string;
    client_error: string;
    authentication_error: string;
    authorization_error: string;
    validation_error: string;
    data_error: string;
    file_error: string;
    upload_error: string;
    download_error: string;
    sync_error: string;
    connection_error: string;
    timeout_error: string;
    rate_limit_error: string;
    quota_exceeded: string;
    storage_error: string;
    database_error: string;
    api_error: string;
    unknown_error: string;
    try_again: string;
    report_error: string;
    contact_support: string;
    refresh_page: string;
    clear_cache: string;
    restart_app: string;
    check_connection: string;
    check_permissions: string;
    update_app: string;
  };
}

// Tipos para namespace warnings
export interface WarningsTranslations {
  warnings: {
    unsaved_changes: string;
    data_loss_warning: string;
    delete_confirmation: string;
    permanent_action: string;
    irreversible_action: string;
    dangerous_action: string;
    system_maintenance: string;
    scheduled_downtime: string;
    performance_impact: string;
    storage_limit: string;
    bandwidth_limit: string;
    session_timeout: string;
    inactivity_warning: string;
    security_warning: string;
    privacy_warning: string;
    update_available: string;
    new_version: string;
    compatibility_warning: string;
    feature_deprecated: string;
    maintenance_mode: string;
    limited_functionality: string;
    reduced_performance: string;
  };
}

// Tipos para namespace success
export interface SuccessTranslations {
  success: {
    operation_completed: string;
    data_saved: string;
    data_updated: string;
    data_deleted: string;
    login_successful: string;
    logout_successful: string;
    registration_successful: string;
    password_reset_successful: string;
    profile_updated: string;
    settings_saved: string;
    backup_created: string;
    export_completed: string;
    import_completed: string;
    sync_completed: string;
    upload_completed: string;
    download_completed: string;
    print_completed: string;
    share_completed: string;
    email_sent: string;
    notification_sent: string;
    task_completed: string;
    goal_achieved: string;
    milestone_reached: string;
    celebration: string;
    well_done: string;
    excellent: string;
    great_job: string;
    keep_going: string;
  };
}

// Tipo unión de todas las traducciones
export type Translations = 
  & CommonTranslations
  & NavigationTranslations
  & FormsTranslations
  & ValidationTranslations
  & UITranslations
  & InventoryTranslations
  & ReportsTranslations
  & SettingsTranslations
  & AuthTranslations
  & AlertsTranslations
  & UnitsTranslations
  & DashboardTranslations
  & MobileTranslations
  & ErrorsTranslations
  & WarningsTranslations
  & SuccessTranslations;

// Tipo para opciones de traducción
export interface TranslationOptions {
  defaultValue?: string;
  count?: number;
  context?: string;
  ns?: string;
  lng?: SupportedLanguage;
  fallbackLng?: SupportedLanguage;
  interpolation?: Record<string, any>;
}

// Tipo para hooks de traducción
export type UseTranslationHook = (
  options?: TranslationOptions
) => {
  t: (key: string, options?: any) => string;
  i18n: any;
  ready: boolean;
};

// Tipo para configuración de formateo
export interface FormattingOptions {
  currency?: string;
  locale?: SupportedLanguage;
  timezone?: string;
  dateStyle?: 'full' | 'long' | 'medium' | 'short';
  timeStyle?: 'full' | 'long' | 'medium' | 'short';
  numberStyle?: 'decimal' | 'currency' | 'percent';
}

// Tipo para callbacks de traducción
export interface TranslationCallbacks {
  onLanguageChange?: (language: SupportedLanguage) => void;
  onNamespaceLoad?: (namespace: string, language: SupportedLanguage) => void;
  onMissingKey?: (key: string, namespace: string, language: SupportedLanguage) => void;
  onTranslationLoad?: (translations: any, language: SupportedLanguage) => void;
  onTranslationLoadError?: (error: Error, language: SupportedLanguage) => void;
}

// Tipo para configuración extendida de i18n
export interface I18nConfig {
  supportedLanguages: SupportedLanguage[];
  defaultLanguage: SupportedLanguage;
  fallbackLanguage: SupportedLanguage;
  lazyLoadNamespaces: string[];
  preloadLanguages: SupportedLanguage[];
  interpolationOptions: Record<string, any>;
  detectionOptions: Record<string, any>;
  backendOptions: Record<string, any>;
  reactOptions: Record<string, any>;
  callbacks?: TranslationCallbacks;
}