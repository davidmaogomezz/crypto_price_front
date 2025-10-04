'use client';

import { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { AuthTokens, User, login, logout, register, LoginParams, RegisterParams } from '@/services/auth';
import { useRouter } from 'next/navigation';
import { setCookie, removeCookie } from '@/utils/cookies';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginParams) => Promise<void>;
  register: (userData: RegisterParams) => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Cargar el estado de autenticación del localStorage al inicio
  useEffect(() => {
    const loadAuthState = () => {
      try {
        const storedUser = localStorage.getItem('user');
        const storedTokens = localStorage.getItem('tokens');
        
        if (storedUser && storedTokens) {
          setUser(JSON.parse(storedUser));
          setTokens(JSON.parse(storedTokens));
          // Asegurarse de que la cookie también existe
          setCookie('tokens', 'true');
        }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        // Si hay un error al parsear, limpiar el localStorage
        localStorage.removeItem('user');
        localStorage.removeItem('tokens');
        removeCookie('tokens');
        removeCookie('credentials');
      } finally {
        // Siempre establecer isLoading a false cuando termine
        setIsLoading(false);
      }
    };

    loadAuthState();
  }, []);

  // Guardar los datos de autenticación en localStorage cuando cambien
  useEffect(() => {
    if (user && tokens) {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('tokens', JSON.stringify(tokens));
    } else {
      localStorage.removeItem('user');
      localStorage.removeItem('tokens');
    }
  }, [user, tokens]);

  const handleLogin = async (credentials: LoginParams) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { user: loggedInUser, tokens: authTokens } = await login(credentials);
      
      // Guardar en state y localStorage
      setUser(loggedInUser);
      setTokens(authTokens);
      
      // Usar timeout para asegurar que la actualización del estado se complete
      setTimeout(() => {
        router.push('/dashboard');
        // Establecer isLoading a false después de la redirección
        setIsLoading(false);
      }, 100);
      
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error durante el inicio de sesión');
      }
      setIsLoading(false);
    }
  };

  const handleRegister = async (userData: RegisterParams) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { user: registeredUser, tokens: authTokens } = await register(userData);
      
      // Guardar en state y localStorage
      setUser(registeredUser);
      setTokens(authTokens);
      
      // Usar timeout para asegurar que la actualización del estado se complete
      setTimeout(() => {
        router.push('/dashboard');
        // Establecer isLoading a false después de la redirección
        setIsLoading(false);
      }, 100);
      
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error durante el registro');
      }
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      if (tokens) {
        await logout(tokens);
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      // Eliminar cookie
      document.cookie = "tokens=; path=/; credentials=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      
      // Limpiar state y localStorage
      setUser(null);
      setTokens(null);
      
      // Redireccionar a home
      router.push('/');
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isLoading,
        isAuthenticated: !!user && !!tokens,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
