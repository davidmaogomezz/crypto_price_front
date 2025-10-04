import { setCookie, removeCookie } from '@/utils/cookies';

export interface User {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
}

export interface AuthTokens {
  'access-token': string;
  client: string;
  uid: string;
}

export interface RegisterParams {
  email: string;
  password: string;
  password_confirmation: string;
  username: string;
  first_name: string;
  last_name: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

// CORREGIR: Usar variable de entorno en lugar de localhost hardcodeado
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://18.228.24.78';
const API_VERSION = '/api/v1';

console.log('🔧 Auth Service - API URL:', `${API_URL}${API_VERSION}`);

export const register = async (userData: RegisterParams): Promise<{ user: User; tokens: AuthTokens }> => {
  try {
    console.log('📝 Registro - enviando a:', `${API_URL}${API_VERSION}/users`);
    
    const response = await fetch(`${API_URL}${API_VERSION}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user: userData }),
    });

    console.log('📝 Registro - response status:', response.status);
    console.log('📝 Registro - response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Error en registro:', errorData);
      throw new Error(errorData.errors?.[0]?.message || 'Error al registrar usuario');
    }

    const data = await response.json();
    console.log('✅ Registro exitoso - data:', data);
    
    // Extraer los tokens de los headers
    const tokens: AuthTokens = {
      'access-token': response.headers.get('access-token') || '',
      client: response.headers.get('client') || '',
      uid: response.headers.get('uid') || '',
    };

    console.log('🔐 Tokens obtenidos en registro:', tokens);

    // Establecer la cookie para el middleware
    setCookie('tokens', 'true');
    setCookie('credentials', JSON.stringify(tokens));

    return { user: data.data, tokens };
  } catch (error) {
    console.error('❌ Error durante el registro:', error);
    throw error;
  }
};

export const login = async (credentials: LoginParams): Promise<{ user: User; tokens: AuthTokens }> => {
  try {
    console.log('🔑 Login - enviando a:', `${API_URL}${API_VERSION}/users/sign_in`);
    console.log('🔑 Login - credentials:', { email: credentials.email, password: '***' });
    
    const response = await fetch(`${API_URL}${API_VERSION}/users/sign_in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user: credentials }),
    });

    console.log('🔑 Login - response status:', response.status);
    console.log('🔑 Login - response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Error en login:', errorData);
      throw new Error(errorData.errors?.[0]?.message || 'Error al iniciar sesión');
    }

    const data = await response.json();
    console.log('✅ Login exitoso - data:', data);
    
    // Extraer los tokens de los headers
    const tokens: AuthTokens = {
      'access-token': response.headers.get('access-token') || '',
      client: response.headers.get('client') || '',
      uid: response.headers.get('uid') || '',
    };

    console.log('🔐 Tokens obtenidos en login:', tokens);

    // Verificar que los tokens no estén vacíos
    if (!tokens['access-token'] || !tokens.client || !tokens.uid) {
      console.error('❌ Tokens incompletos recibidos:', tokens);
      throw new Error('Tokens de autenticación incompletos recibidos del servidor');
    }

    // Establecer la cookie para el middleware
    setCookie('tokens', 'true');
    setCookie('credentials', JSON.stringify(tokens));

    return { user: data.data, tokens };
  } catch (error) {
    console.error('❌ Error durante el login:', error);
    throw error;
  }
};

export const logout = async (tokens: AuthTokens): Promise<boolean> => {
  console.log('🚪 Logout - enviando a:', `${API_URL}${API_VERSION}/users/sign_out`);
  console.log('🚪 Logout - tokens:', tokens);
  
  const response = await fetch(`${API_URL}${API_VERSION}/users/sign_out`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'access-token': tokens['access-token'],
      'client': tokens.client,
      'uid': tokens.uid,
    },
  });

  console.log('🚪 Logout - response status:', response.status);

  if (!response.ok) {
    console.error('❌ Error al cerrar sesión:', response.status);
    throw new Error('Error al cerrar sesión');
  }

  // Eliminar la cookie
  removeCookie('tokens');
  removeCookie('credentials');
  
  const data = await response.json();
  console.log('✅ Logout exitoso:', data);
  return data.success;
};

export const resetPassword = async (email: string, redirectUrl: string): Promise<boolean> => {
  console.log('🔄 Reset password - enviando a:', `${API_URL}${API_VERSION}/users/password`);
  
  const response = await fetch(`${API_URL}${API_VERSION}/users/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, redirect_url: redirectUrl }),
  });

  console.log('🔄 Reset password - response status:', response.status);

  if (!response.ok) {
    throw new Error('Error al solicitar restablecimiento de contraseña');
  }

  const data = await response.json();
  return data.success;
};
