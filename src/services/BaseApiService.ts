import { AuthTokens } from "./auth";
import { getCookie } from "@/utils/cookies";

interface ApiRequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

export abstract class BaseApiService {
  protected readonly API_URL: string;

  constructor() {
    this.API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005';
  }

  /**
   * Obtiene los tokens de autenticación almacenados en cookies
   */
  protected getAuthTokens(): AuthTokens | null {
    try {
      const storedTokens = getCookie('credentials');
      return storedTokens ? JSON.parse(storedTokens) as AuthTokens : null;
    } catch (e) {
      console.error('Error obteniendo tokens de autenticación:', e);
      return null;
    }
  }

  /**
   * Construye los headers de autenticación para las peticiones API
   */
  protected getAuthHeaders(tokens: AuthTokens | null): Record<string, string> {
    if (!tokens) {
      return { 'Content-Type': 'application/json' };
    }

    return {
      'Content-Type': 'application/json',
      'access-token': tokens["access-token"],
      'client': tokens.client,
      'uid': tokens.uid
    };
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

    if (useAuthToken && !tokens) {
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
      const response = await fetch(`${this.API_URL}${endpoint}`, requestOptions);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || errorData.message || `Error de API: ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error(`Error en petición a ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Construye una cadena de consulta a partir de un objeto de parámetros
   */
  protected buildQueryString(params: Record<string, any>): string {
    const validParams = Object.entries(params)
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`);

    return validParams.length > 0 ? `?${validParams.join('&')}` : '';
  }
}
