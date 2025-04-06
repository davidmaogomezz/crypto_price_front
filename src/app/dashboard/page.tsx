'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCookie } from '@/utils/cookies';

export default function Dashboard() {
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const [isPageLoading, setIsPageLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        console.log('Dashboard useEffect - Auth state:', { isLoading, isAuthenticated });
        
        // Verificar si hay autenticación en cookies como fallback
        const hasTokenCookie = getCookie('tokens') === 'true';
        console.log('hasTokenCookie:', hasTokenCookie);
        
        // Establecer un tiempo máximo de carga (5 segundos)
        const maxLoadingTimer = setTimeout(() => {
            if (isPageLoading) {
                console.log('Tiempo máximo de carga alcanzado, redirigiendo a home');
                setIsPageLoading(false);
                router.push('/');
            }
        }, 5000);
        
        // Comprobar estado de autenticación cuando isLoading cambie a false
        if (!isLoading) {
            if (!isAuthenticated && !hasTokenCookie) {
                console.log('No autenticado, redirigiendo a home');
                router.push('/');
            } else {
                console.log('Autenticado, mostrando dashboard');
                setIsPageLoading(false);
            }
        }
        
        return () => {
            clearTimeout(maxLoadingTimer);
        };
    }, [isLoading, isAuthenticated, router, isPageLoading]);

    // Mostrar spinner solo por un tiempo razonable, con un mensaje después de 3 segundos
    const [showLoadingMessage, setShowLoadingMessage] = useState(false);
    
    useEffect(() => {
        const messageTimer = setTimeout(() => {
            if (isLoading || isPageLoading) {
                setShowLoadingMessage(true);
            }
        }, 3000);
        
        return () => clearTimeout(messageTimer);
    }, [isLoading, isPageLoading]);

    if (isLoading || isPageLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
                {showLoadingMessage && (
                    <p className="text-gray-400 text-center max-w-md px-4">
                        Si la carga tarda más de lo esperado, puedes intentar 
                        <button 
                            onClick={() => router.push('/')}
                            className="text-blue-400 underline ml-1"
                        >
                            volver a la página de inicio
                        </button>
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-5xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold">Dashboard</h1>
                        <p className="text-gray-400">Bienvenido, {user?.first_name} {user?.last_name}</p>
                    </div>
                    <button 
                        onClick={() => logout()}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                    >
                        Cerrar Sesión
                    </button>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-gray-800 p-6 rounded-lg shadow-md">
                        <h2 className="text-xl font-bold mb-4">Estado del Bot</h2>
                        <div className="flex items-center space-x-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            <span>Activo y operando</span>
                        </div>
                    </div>
                    
                    <div className="bg-gray-800 p-6 rounded-lg shadow-md">
                        <h2 className="text-xl font-bold mb-4">Operaciones de Hoy</h2>
                        <p className="text-3xl font-bold text-blue-400">12</p>
                        <p className="text-gray-400">3 compras, 9 ventas</p>
                    </div>
                    
                    <div className="bg-gray-800 p-6 rounded-lg shadow-md">
                        <h2 className="text-xl font-bold mb-4">Rentabilidad</h2>
                        <p className="text-3xl font-bold text-green-500">+2.4%</p>
                        <p className="text-gray-400">Últimas 24 horas</p>
                    </div>
                </div>

                <div className="mt-8 bg-gray-800 p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-bold mb-4">Últimas Operaciones</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-700 text-gray-300">
                                <tr>
                                    <th className="px-4 py-3 rounded-tl-lg">Fecha/Hora</th>
                                    <th className="px-4 py-3">Par</th>
                                    <th className="px-4 py-3">Tipo</th>
                                    <th className="px-4 py-3">Precio</th>
                                    <th className="px-4 py-3">Cantidad</th>
                                    <th className="px-4 py-3 rounded-tr-lg">Resultado</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b border-gray-700">
                                    <td className="px-4 py-3">2023-06-15 14:23</td>
                                    <td className="px-4 py-3">BTC/USDT</td>
                                    <td className="px-4 py-3 text-green-500">Compra</td>
                                    <td className="px-4 py-3">$30,145.32</td>
                                    <td className="px-4 py-3">0.05 BTC</td>
                                    <td className="px-4 py-3 text-green-500">+$120.50</td>
                                </tr>
                                <tr className="border-b border-gray-700">
                                    <td className="px-4 py-3">2023-06-15 12:05</td>
                                    <td className="px-4 py-3">ETH/USDT</td>
                                    <td className="px-4 py-3 text-red-500">Venta</td>
                                    <td className="px-4 py-3">$1,857.24</td>
                                    <td className="px-4 py-3">1.2 ETH</td>
                                    <td className="px-4 py-3 text-red-500">-$45.80</td>
                                </tr>
                                <tr>
                                    <td className="px-4 py-3">2023-06-15 09:47</td>
                                    <td className="px-4 py-3">SOL/USDT</td>
                                    <td className="px-4 py-3 text-green-500">Compra</td>
                                    <td className="px-4 py-3">$23.76</td>
                                    <td className="px-4 py-3">15 SOL</td>
                                    <td className="px-4 py-3 text-green-500">+$87.25</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}