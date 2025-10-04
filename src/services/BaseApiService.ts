import { AuthTokens } from "./auth";
import { getCookie } from "@/utils/cookies";

interface ApiRequestOptions {
  method?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body?: any;
  headers?: Record<string, string>;
}

export abstract class BaseApiService {
  protected readonly API_URL: string;

  constructor() {
    this.API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://18.228.24.78';
    console.log('🔧 BaseApiService - API URL:', this.API_URL);
  }

  /**
   * Obtiene los tokens de autenticación almacenados en cookies
   */
  protected getAuthTokens(): AuthTokens | null {
    try {
      const storedTokens = getCookie('credentials');
      const tokens = storedTokens ? JSON.parse(storedTokens) as AuthTokens : null;
      
      if (tokens) {
        console.log('🔐 BaseApiService - Tokens obtenidos:', {
          'access-token': tokens['access-token'] ? '***' : 'empty',
          client: tokens.client ? '***' : 'empty',
          uid: tokens.uid || 'empty'
        });
      } else {
        console.log('⚠️ BaseApiService - No se encontraron tokens');
      }
      
      return tokens;
    } catch (e) {
      console.error('❌ Error obteniendo tokens de autenticación:', e);
      return null;
    }
  }

  /**
   * Construye los headers de autenticación para las peticiones API
   */
  protected getAuthHeaders(tokens: AuthTokens | null): Record<string, string> {
    const baseHeaders = { 'Content-Type': 'application/json' };
    
    if (!tokens) {
      console.log('📤 Headers sin autenticación:', baseHeaders);
      return baseHeaders;
    }

    const authHeaders = {
      ...baseHeaders,
      'access-token': tokens["access-token"],
      'client': tokens.client,
      'uid': tokens.uid
    };
    
    console.log('📤 Headers con autenticación:', {
      'Content-Type': 'application/json',
      'access-token': tokens["access-token"] ? '***' : 'empty',
      'client': tokens.client ? '***' : 'empty',
      'uid': tokens.uid || 'empty'
    });
    
    return authHeaders;
  }

  /**
   * Realiza una petición a la API con autenticación
   */
  protected async request<T>(
    endpoint: string,
    options?: ApiRequestOptions,
    useAuthToken: boolean = true
  ): Promise<T> {
    const tokens = useAuthToken ? this.getAuthTokens() : null;
    const fullUrl = `${this.API_URL}${endpoint}`;

    console.log(`📡 API Request: ${options?.method || 'GET'} ${fullUrl}`);

    if (useAuthToken && !tokens) {
      console.error('❌ No hay credenciales de autenticación para endpoint:', endpoint);
      throw new Error('No hay credenciales de autenticación');
    }

    const headers = {
      ...this.getAuthHeaders(tokens),
      ...(options?.headers || {})
    };

    const requestOptions: RequestInit = {
      method: options?.method || 'GET',
      headers,
      ...(options?.body ? { body: JSON.stringify(options.body) } : {})
    };

    try {
      const response = await fetch(fullUrl, requestOptions);
      
      console.log(`📡 API Response: ${response.status} ${endpoint}`);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error(`❌ API Error ${response.status}:`, errorData);
        throw new Error(
          errorData.error || errorData.message || `Error de API: ${response.status}`
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let data: any = null;
      const text = await response.text();
      if (text) {
        data = JSON.parse(text);
      }
      console.log(`✅ API Success: ${endpoint}`, data);
      return data;
    } catch (error) {
      console.error(`❌ Error en petición a ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Construye una cadena de consulta a partir de un objeto de parámetros
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected buildQueryString(params: Record<string, any>): string {
    const validParams = Object.entries(params)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`);

    return validParams.length > 0 ? `?${validParams.join('&')}` : '';
  }
}
