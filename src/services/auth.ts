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

const API_URL = 'http://localhost:3005/api/v1';

export const register = async (userData: RegisterParams): Promise<{ user: User; tokens: AuthTokens }> => {
  try {
    const response = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user: userData }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.errors?.[0]?.message || 'Error al registrar usuario');
    }

    const data = await response.json();
    
    // Extraer los tokens de los headers
    const tokens: AuthTokens = {
      'access-token': response.headers.get('access-token') || '',
      client: response.headers.get('client') || '',
      uid: response.headers.get('uid') || '',
    };

    // Establecer la cookie para el middleware
    setCookie('tokens', 'true');
    setCookie('credentials', JSON.stringify(tokens));

    return { user: data.data, tokens };
  } catch (error) {
    console.error('Error durante el registro:', error);
    throw error;
  }
};

export const login = async (credentials: LoginParams): Promise<{ user: User; tokens: AuthTokens }> => {
  try {
    const response = await fetch(`${API_URL}/users/sign_in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user: credentials }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.errors?.[0]?.message || 'Error al iniciar sesión');
    }

    const data = await response.json();
    
    // Extraer los tokens de los headers
    const tokens: AuthTokens = {
      'access-token': response.headers.get('access-token') || '',
      client: response.headers.get('client') || '',
      uid: response.headers.get('uid') || '',
    };

    // Establecer la cookie para el middleware
    setCookie('tokens', 'true');
    setCookie('credentials', JSON.stringify(tokens));

    return { user: data.data, tokens };
  } catch (error) {
    console.error('Error durante el login:', error);
    throw error;
  }
};

export const logout = async (tokens: AuthTokens): Promise<boolean> => {
  const response = await fetch(`${API_URL}/users/sign_out`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'access-token': tokens['access-token'],
      'client': tokens.client,
      'uid': tokens.uid,
    },
  });

  if (!response.ok) {
    throw new Error('Error al cerrar sesión');
  }

  // Eliminar la cookie
  removeCookie('tokens');
  removeCookie('credentials');
  
  const data = await response.json();
  return data.success;
};

export const resetPassword = async (email: string, redirectUrl: string): Promise<boolean> => {
  const response = await fetch(`${API_URL}/users/password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, redirect_url: redirectUrl }),
  });

  if (!response.ok) {
    throw new Error('Error al solicitar restablecimiento de contraseña');
  }

  const data = await response.json();
  return data.success;
};
