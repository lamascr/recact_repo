export interface Config {
  environment: 'development' | 'staging' | 'production';
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey: string;
  };
  api: {
    baseUrl: string;
    timeout: number;
  };
  features: {
    offlineMode: boolean;
    analytics: boolean;
    crashReporting: boolean;
  };
}

const config: Config = {
  environment: __DEV__ ? 'development' : 'production',
  supabase: {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
    anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },
  api: {
    baseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.valveinventory.com',
    timeout: 30000,
  },
  features: {
    offlineMode: true,
    analytics: !__DEV__,
    crashReporting: !__DEV__,
  },
};

export default config;