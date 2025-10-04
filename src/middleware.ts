import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Lista de rutas que requieren autenticación
const protectedRoutes = ['/dashboard'];

// Lista de rutas para usuarios no autenticados
const authRoutes = ['/', '/login', '/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Extraer el valor de la cookie tokens
  const tokensValue = request.cookies.get('tokens')?.value;
  const credentialsValue = request.cookies.get('credentials')?.value;
  const hasTokenCookie = tokensValue === 'true';
  
  // Verificar que también tengamos las credenciales
  let hasValidCredentials = false;
  if (credentialsValue) {
    try {
      const credentials = JSON.parse(credentialsValue);
      hasValidCredentials = !!(credentials['access-token'] && credentials.client && credentials.uid);
    } catch (e) {
      console.error('Error parsing credentials in middleware:', e);
    }
  }
  
  // Verificar autenticación alternativa - obtener del header si existe
  const authHeader = request.headers.get('x-auth-token');
  const isAuthenticated = (hasTokenCookie && hasValidCredentials) || !!authHeader;
  
  console.log('Middleware:', { 
    pathname, 
    hasTokenCookie, 
    hasValidCredentials,
    isAuthenticated,
    apiUrl: process.env.NEXT_PUBLIC_API_URL 
  });
  
  // Si es una ruta protegida y no está autenticado, redirigir a la página principal
  if (protectedRoutes.some(route => pathname.startsWith(route)) && !isAuthenticated) {
    console.log('Middleware: redirigiendo a home desde ruta protegida');
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  // Si es una ruta de autenticación (incluyendo la página de inicio) y ya está autenticado, redirigir al dashboard
  if (authRoutes.some(route => pathname === route) && isAuthenticated) {
    console.log('Middleware: redirigiendo a dashboard desde ruta de autenticación');
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  // Rutas en las que se ejecutará el middleware
  matcher: ['/', '/dashboard/:path*', '/login', '/register'],
};
