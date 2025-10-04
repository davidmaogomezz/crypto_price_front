"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCookie } from "@/utils/cookies";
import TradingViewChart from "@/components/TradingViewChart";
import CryptoSelector from "@/components/CryptoSelector";
import MarketAnalysis from "@/components/MarketAnalysis";
import BalanceModal from "@/components/BalanceModal";
import OrderModal from "@/components/OrderModal";
import BotListModal from "@/components/BotListModal";
import TestnetToggle from "@/components/TestnetToggle";
import { AuthTokens } from "@/services/auth";
import { getProfile, UserProfile } from "@/services/userService";
import SimpleBotListModal from "@/components/SimpleBotListModal";
import BinanceConfigModal from "@/components/BinanceConfigModal";

// Lista de criptomonedas disponibles
const AVAILABLE_CRYPTOS = [
  { id: "BTCUSDT", name: "Bitcoin" },
  { id: "ETHUSDT", name: "Ethereum" },
  { id: "BNBUSDT", name: "Binance Coin" },
  { id: "SOLUSDT", name: "Solana" },
  { id: "ADAUSDT", name: "Cardano" },
];

// Intervalos de tiempo disponibles
const TIME_INTERVALS = [
  { id: "1", name: "1m" },
  { id: "5", name: "5m" },
  { id: "15", name: "15m" },
  { id: "60", name: "1h" },
  { id: "240", name: "4h" },
  { id: "D", name: "1D" },
];

export default function Dashboard() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [isPageLoading, setIsPageLoading] = useState(true);
  const router = useRouter();

  // Estados para el gráfico de TradingView
  const [selectedSymbol, setSelectedSymbol] = useState("BTCUSDT");
  const [selectedInterval, setSelectedInterval] = useState("1");
  const [showRSI, setShowRSI] = useState(true);
  const [showBollinger, setShowBollinger] = useState(true);
  const [chartError, setChartError] = useState<string | null>(null);

  // Estado para el modal de balances
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
  // Estado para el modal de trading
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  // Estado para el modal de bots
  const [isBotModalOpen, setIsBotModalOpen] = useState(false);
  // Estado para el modal de Simple Bots
  const [isSimpleBotModalOpen, setIsSimpleBotModalOpen] = useState(false);
  // Precio actual para usar en el modal de trading
  const [currentPrice, setCurrentPrice] = useState<number>(0);

  // Estado para el perfil de usuario
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isTestnetMode, setIsTestnetMode] = useState<boolean>(false);
  const [isProfileLoading, setIsProfileLoading] = useState<boolean>(true);

  // Estado para el modal de configuración de Binance
  const [isBinanceConfigModalOpen, setIsBinanceConfigModalOpen] = useState(false);

  useEffect(() => {
    console.log("Dashboard useEffect - Auth state:", {
      isLoading,
      isAuthenticated,
    });

    // Verificar si hay autenticación en cookies como fallback
    const hasTokenCookie = getCookie("tokens") === "true";
    const storedTokens = getCookie("credentials");
    const parsedTokens = storedTokens
      ? (JSON.parse(storedTokens) as AuthTokens)
      : null;
    console.log("hasTokenCookie:", hasTokenCookie);
    console.log("parsedTokens:", parsedTokens);

    // Establecer un tiempo máximo de carga (5 segundos)
    const maxLoadingTimer = setTimeout(() => {
      if (isPageLoading) {
        console.log("Tiempo máximo de carga alcanzado, redirigiendo a home");
        setIsPageLoading(false);
        router.push("/");
      }
    }, 5000);

    // Comprobar estado de autenticación cuando isLoading cambie a false
    if (!isLoading) {
      if (!isAuthenticated && !hasTokenCookie) {
        console.log("No autenticado, redirigiendo a home");
        router.push("/");
      } else {
        console.log("Autenticado, mostrando dashboard");
        setIsPageLoading(false);

        // Cargar el perfil del usuario cuando estamos autenticados
        loadUserProfile();
      }
    }

    return () => {
      clearTimeout(maxLoadingTimer);
    };
  }, [isLoading, isAuthenticated, router, isPageLoading]);

  // Función para cargar el perfil del usuario
  const loadUserProfile = async () => {
    try {
      setIsProfileLoading(true);
      const profile = await getProfile();
      setUserProfile(profile);
      setIsTestnetMode(profile.mode_testnet);
      console.log("Perfil de usuario cargado:", profile);
    } catch (error) {
      console.error("Error al cargar el perfil del usuario:", error);
    } finally {
      setIsProfileLoading(false);
    }
  };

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

  // Función para actualizar el precio actual desde el componente TradingViewChart
  const handlePriceUpdate = (price: number) => {
    setCurrentPrice(price);
  };

  // Función para manejar las actualizaciones del perfil
  const handleProfileUpdate = (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    setIsTestnetMode(updatedProfile.mode_testnet);
  };

  // Verificar si el usuario tiene credenciales configuradas
  const hasAnyCredentials = userProfile?.has_production_credentials || 
    userProfile?.has_testnet_credentials || 
    userProfile?.binance_api_key || 
    userProfile?.binance_test_api_key;

  // Función para manejar click en bots cuando no hay credenciales
  const handleBotsClick = () => {
    if (!hasAnyCredentials) {
      alert("Debes configurar tus credenciales de Binance antes de usar los bots de trading.");
      setIsBinanceConfigModalOpen(true);
      return;
    }
    setIsSimpleBotModalOpen(true);
  };

  // Función para manejar click en trading cuando no hay credenciales
  const handleTradingClick = () => {
    if (!hasAnyCredentials) {
      alert("Debes configurar tus credenciales de Binance antes de realizar operaciones de trading.");
      setIsBinanceConfigModalOpen(true);
      return;
    }
    setIsOrderModalOpen(true);
  };

  // Función para manejar click en balances cuando no hay credenciales
  const handleBalancesClick = () => {
    if (!hasAnyCredentials) {
      alert("Debes configurar tus credenciales de Binance antes de consultar tus balances.");
      setIsBinanceConfigModalOpen(true);
      return;
    }
    setIsBalanceModalOpen(true);
  };

  if (isLoading || isPageLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        {showLoadingMessage && (
          <p className="text-gray-400 text-center max-w-md px-4">
            Si la carga tarda más de lo esperado, puedes intentar
            <button
              onClick={() => router.push("/")}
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
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header compacto */}
      <header className="bg-gray-800 px-4 py-3 flex justify-between items-center border-b border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
          </div>
          <h1 className="text-xl font-bold">CryptoBot Trading</h1>
          {/* Indicador de modo testnet */}
          {isProfileLoading ? (
            <div className="px-3 py-1 bg-gray-700 text-gray-400 text-sm rounded-md">
              Cargando...
            </div>
          ) : (
            <TestnetToggle
              initialIsTestnet={isTestnetMode}
              userProfile={userProfile}
              onUpdate={handleProfileUpdate}
            />
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Botón de configuración de API */}
          <button
            onClick={() => setIsBinanceConfigModalOpen(true)}
            className="px-3 py-1 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700 transition-colors flex items-center gap-1"
            title="Configurar API Binance"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            API
          </button>

          {/* Botón de bots de trading simples */}
          <button
            onClick={handleBotsClick}
            className={`px-3 py-1 text-white text-sm rounded-md transition-colors flex items-center gap-1 ${
              hasAnyCredentials 
                ? "bg-teal-600 hover:bg-teal-700" 
                : "bg-gray-500 hover:bg-gray-600"
            }`}
            title={hasAnyCredentials ? "Gestionar bots de trading" : "Configura credenciales de Binance"}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="5" y="4" width="14" height="16" rx="2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="8" y="8" width="3" height="2" rx="0.5" fill="currentColor" />
              <rect x="13" y="8" width="3" height="2" rx="0.5" fill="currentColor" />
              <line x1="8" y1="14" x2="16" y2="14" strokeWidth="2" strokeLinecap="round" />
              <line x1="5" y1="18" x2="3" y2="18" strokeWidth="2" strokeLinecap="round" />
              <line x1="21" y1="18" x2="19" y2="18" strokeWidth="2" strokeLinecap="round" />
              <path d="M9 19v2" strokeWidth="2" strokeLinecap="round" />
              <path d="M15 19v2" strokeWidth="2" strokeLinecap="round" />
              <path d="M7 3v2" strokeWidth="2" strokeLinecap="round" />
              <path d="M17 3v2" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Bots
            {!hasAnyCredentials && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.368 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            )}
          </button>

          {/* Botón de trading */}
          <button
            onClick={handleTradingClick}
            className={`px-3 py-1 text-white text-sm rounded-md transition-colors flex items-center gap-1 ${
              hasAnyCredentials 
                ? "bg-blue-600 hover:bg-blue-700" 
                : "bg-gray-500 hover:bg-gray-600"
            }`}
            title={hasAnyCredentials ? "Realizar operaciones de trading" : "Configura credenciales de Binance"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
              />
            </svg>
            $
            {!hasAnyCredentials && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.368 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            )}
          </button>

          {/* Botón de balances */}
          <button
            onClick={handleBalancesClick}
            className={`px-3 py-1 text-white text-sm rounded-md transition-colors flex items-center gap-1 ${
              hasAnyCredentials 
                ? "bg-green-600 hover:bg-green-700" 
                : "bg-gray-500 hover:bg-gray-600"
            }`}
            title={hasAnyCredentials ? "Ver balances de Binance" : "Configura credenciales de Binance"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Balances
            {!hasAnyCredentials && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.368 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            )}
          </button>

          <button
            onClick={() => logout()}
            className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
          >
            {userProfile?.email}
          </button>
        </div>
      </header>

      {/* Contenido principal a ancho completo sin container */}
      <div className="w-full p-2">
        {/* Panel de controles compacto */}
        <div className="bg-gray-800 rounded-lg shadow-lg p-4 mb-4">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Selector de criptomonedas */}
              <CryptoSelector
                selectedSymbol={selectedSymbol}
                onSymbolChange={setSelectedSymbol}
                availableSymbols={AVAILABLE_CRYPTOS}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Selector de intervalo */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">Intervalo:</span>
                <select
                  value={selectedInterval}
                  onChange={(e) => setSelectedInterval(e.target.value)}
                  className="bg-gray-700 border border-gray-600 rounded-md px-2 py-1 text-sm"
                >
                  {TIME_INTERVALS.map((interval) => (
                    <option key={interval.id} value={interval.id}>
                      {interval.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Toggles para indicadores */}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={showRSI}
                    onChange={(e) => setShowRSI(e.target.checked)}
                    className="form-checkbox h-4 w-4 text-blue-600 rounded"
                  />
                  RSI
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={showBollinger}
                    onChange={(e) => setShowBollinger(e.target.checked)}
                    className="form-checkbox h-4 w-4 text-blue-600 rounded"
                  />
                  Bollinger
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Panel principal de Gráfico */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Gráfico a ancho completo en móvil, 3/4 en desktop */}
          <div className="lg:col-span-3 bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
            {chartError ? (
              <div className="flex flex-col items-center justify-center h-[80vh] bg-gray-800 p-4">
                <p className="text-red-400 mb-4">{chartError}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700"
                >
                  Recargar página
                </button>
              </div>
            ) : (
              <div className="h-[80vh]">
                <TradingViewChart
                  symbol={selectedSymbol}
                  interval={selectedInterval}
                  showRSI={showRSI}
                  showBollinger={showBollinger}
                  onPriceUpdate={handlePriceUpdate}
                />
              </div>
            )}
          </div>

          {/* Panel de análisis */}
          <div className="lg:col-span-1">
            <MarketAnalysis symbol={selectedSymbol} />
          </div>
        </div>
      </div>

      {/* Modal de balances */}
      <BalanceModal
        isOpen={isBalanceModalOpen}
        onClose={() => setIsBalanceModalOpen(false)}
      />

      {/* Modal de trading */}
      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        symbol={selectedSymbol}
        currentPrice={currentPrice}
      />

      {/* Modal de bots avanzados */}
      <BotListModal
        isOpen={isBotModalOpen}
        onClose={() => setIsBotModalOpen(false)}
      />
      
      {/* Modal de bots simples */}
      <SimpleBotListModal
        isOpen={isSimpleBotModalOpen}
        onClose={() => setIsSimpleBotModalOpen(false)}
      />

      {/* Modal de configuración de Binance */}
      <BinanceConfigModal
        isOpen={isBinanceConfigModalOpen}
        onClose={() => setIsBinanceConfigModalOpen(false)}
        userProfile={userProfile}
        onUpdate={handleProfileUpdate}
      />
    </div>
  );
}
