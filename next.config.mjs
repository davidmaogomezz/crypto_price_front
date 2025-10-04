/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permitir conexiones externas para las imágenes si las usas
  images: {
    domains: ['localhost', '18.228.24.78'],
  },
  
  // Variables de entorno públicas
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  
  // Configuración para desarrollo
  async rewrites() {
    return [
      // Proxy para evitar problemas de CORS en desarrollo si es necesario
      {
        source: '/api/proxy/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://18.228.24.78'}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
