import React, { useState } from "react";
import { toggleTestnetMode, UserProfile } from "@/services/userService";

interface TestnetToggleProps {
  initialIsTestnet: boolean;
  userProfile?: UserProfile | null;
  onUpdate?: (updatedProfile: UserProfile) => void;
  className?: string;
}

const TestnetToggle: React.FC<TestnetToggleProps> = ({
  initialIsTestnet,
  userProfile,
  onUpdate,
  className = "",
}) => {
  const [isTestnet, setIsTestnet] = useState<boolean>(initialIsTestnet);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState<boolean>(false);

  // Verificar si el usuario puede cambiar a producción
  const canSwitchToProduction =
    userProfile?.has_production_credentials ||
    (userProfile?.binance_api_key && userProfile?.binance_api_secret);

  const handleToggle = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const newState = !isTestnet;

      // Si intenta cambiar a producción sin credenciales, mostrar error
      if (isTestnet && !canSwitchToProduction) {
        setError(
          "Debes configurar tus credenciales de producción antes de cambiar al modo real"
        );
        return;
      }

      // Confirmar antes de cambiar al modo real
      if (
        isTestnet &&
        !confirm(
          "¿Estás seguro de que deseas cambiar a modo REAL? Esta acción afectará a tus fondos reales."
        )
      ) {
        return;
      }

      const updatedProfile = await toggleTestnetMode(newState);
      setIsTestnet(updatedProfile.mode_testnet);

      if (onUpdate) {
        onUpdate(updatedProfile);
      }
    } catch (err) {
      console.error("Error al cambiar el modo testnet:", err);
      setError(err instanceof Error ? err.message : "Error al cambiar el modo");
    } finally {
      setIsLoading(false);
    }
  };

  const isDisabled = isLoading || (isTestnet && !canSwitchToProduction);

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={handleToggle}
        disabled={isDisabled}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={`
          px-3 py-1 rounded-md text-white text-sm font-medium transition-colors
          flex items-center gap-2
          ${isLoading ? "opacity-50 cursor-wait" : ""}
          ${isDisabled && !isLoading ? "opacity-50 cursor-not-allowed" : ""}
          ${
            isTestnet
              ? "bg-purple-600 hover:bg-purple-700"
              : "bg-red-600 hover:bg-red-700"
          }
        `}
      >
        {isLoading ? (
          <div className="animate-spin rounded-full h-3 w-3 border-t-2 border-b-2 border-white"></div>
        ) : isTestnet ? (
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
              d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
            />
          </svg>
        ) : (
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
              d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
            />
          </svg>
        )}
        <span>{isTestnet ? "Modo Testnet" : "Modo Real"}</span>
      </button>

      {showTooltip && (
        <div className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-2 w-56 px-3 py-2 bg-gray-800 text-white text-xs rounded shadow-lg z-50">
          <p>
            {isTestnet
              ? canSwitchToProduction
                ? "En modo testnet, todas las operaciones se realizan en un entorno de prueba sin afectar a fondos reales."
                : "Configura tus credenciales de producción para poder cambiar al modo real."
              : "¡Advertencia! En modo real, las operaciones afectarán a tus fondos reales en Binance."}
          </p>
          <div className="absolute left-1/2 transform -translate-x-1/2 top-full -mt-1 border-solid border-t-gray-800 border-t-4 border-x-transparent border-x-4 border-b-0"></div>
        </div>
      )}

      {error && (
        <div className="absolute left-0 transform -translate-y-full -top-2 w-64 bg-red-600/90 text-white text-xs p-2 rounded shadow-lg z-10">
          {error}
        </div>
      )}
    </div>
  );
};

export default TestnetToggle;
