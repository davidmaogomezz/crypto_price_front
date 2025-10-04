"use client";

import React, { useState, useEffect } from "react";
import { createSimpleBot, SimpleBotCreationData } from "@/services/simpleBotService";
import { useAlerts } from "@/contexts/AlertContext";
import { UserProfile } from "@/services/userService";

interface SimpleBotCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBotCreated: () => void;
  userProfile?: UserProfile | null; // Agregar perfil del usuario
}

// Lista de criptomonedas disponibles
const AVAILABLE_SYMBOLS = [
  { id: "BTCUSDT", name: "Bitcoin (BTC/USDT)" },
  { id: "ETHUSDT", name: "Ethereum (ETH/USDT)" },
  { id: "BNBUSDT", name: "Binance Coin (BNB/USDT)" },
  { id: "SOLUSDT", name: "Solana (SOL/USDT)" },
  { id: "ADAUSDT", name: "Cardano (ADA/USDT)" },
  { id: "DOGEUSDT", name: "Dogecoin (DOGE/USDT)" },
  { id: "XRPUSDT", name: "Ripple (XRP/USDT)" },
  { id: "DOTUSDT", name: "Polkadot (DOT/USDT)" },
];

const SimpleBotCreationModal: React.FC<SimpleBotCreationModalProps> = ({
  isOpen,
  onClose,
  onBotCreated,
  userProfile, // Recibir perfil del usuario
}) => {
  const { showSuccess, showError } = useAlerts();
  
  // Estado para almacenar la nueva configuración del bot
  const [formData, setFormData] = useState<SimpleBotCreationData>({
    name: "",
    symbol: "BTCUSDT",
    capital_amount: 1000,
    capital_percentage: 100,
    rsi_signal: true,
    stochastic_signal: false,
    ema_signal: true,
    macd_signal: false,
    bollinger_signal: false,
    // Nuevos campos para stop loss y trailing stop
    stop_loss_enabled: false,
    stop_loss_percentage: 2.0,
    trailing_stop_enabled: false,
    trailing_stop_percentage: 1.0,
    trailing_stop_activation_percentage: 0.5
  });

  // Estado para el envío del formulario
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Estado para pestañas
  const [activeTab, setActiveTab] = useState("basic");

  // Resetear el formulario cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccess(false);
      setActiveTab("basic");
      setFormData({
        name: "",
        symbol: "BTCUSDT",
        capital_amount: 1000,
        capital_percentage: 100,
        rsi_signal: true,
        stochastic_signal: false,
        ema_signal: true,
        macd_signal: false,
        bollinger_signal: false,
        stop_loss_enabled: false,
        stop_loss_percentage: 2.0,
        trailing_stop_enabled: false,
        trailing_stop_percentage: 1.0,
        trailing_stop_activation_percentage: 0.5
      });
    }
  }, [isOpen]);

  // Manejador para campos básicos
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    // Para inputs numéricos, convertir a número
    if (type === "number") {
      setFormData({
        ...formData,
        [name]: parseFloat(value) || 0
      });
    } 
    // Para checkbox, tratar aparte
    else if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData({
        ...formData,
        [name]: checked
      });
    } 
    // Para el resto de inputs
    else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validar datos mínimos
      if (!formData.name) {
        throw new Error("El nombre del bot es obligatorio");
      }

      if (formData.capital_amount <= 0) {
        throw new Error("El capital debe ser mayor que 0");
      }

      // Asegurarse de que al menos una señal esté activada
      if (
        !formData.rsi_signal && 
        !formData.stochastic_signal && 
        !formData.ema_signal && 
        !formData.macd_signal && 
        !formData.bollinger_signal
      ) {
        throw new Error("Debe activar al menos una señal");
      }

      // Validar stop loss y trailing stop si están habilitados
      if (formData.stop_loss_enabled && formData.stop_loss_percentage <= 0) {
        throw new Error("El porcentaje de stop loss debe ser mayor que 0");
      }
      
      if (formData.trailing_stop_enabled) {
        if (formData.trailing_stop_percentage <= 0) {
          throw new Error("El porcentaje de trailing stop debe ser mayor que 0");
        }
        if (formData.trailing_stop_activation_percentage <= 0) {
          throw new Error("El porcentaje de activación de trailing stop debe ser mayor que 0");
        }
      }

      // Mostrar advertencia sobre el modo de creación
      const currentMode = userProfile?.mode_testnet ? 'testnet' : 'real';
      const modeMessage = userProfile?.mode_testnet 
        ? 'Este bot se creará en modo TESTNET (pruebas).'
        : 'Este bot se creará en modo REAL (fondos reales).';
      
      if (!confirm(`${modeMessage} ¿Continuar?`)) {
        return;
      }

      await createSimpleBot(formData);
      showSuccess(`Bot creado con éxito en modo ${currentMode}`);
      setSuccess(true);
      onBotCreated(); // Recargar la lista de bots
      
      // Cerrar el modal después de un breve retraso para mostrar el éxito
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Error al crear el bot:", err);
      const errorMessage = err instanceof Error ? err.message : "Error desconocido al crear el bot";
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  // Renderizar contenido según la pestaña activa
  const renderTabContent = () => {
    switch (activeTab) {
      case "basic":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Nombre del bot <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej: Mi Bot RSI BTC"
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Par de trading
              </label>
              <select
                name="symbol"
                value={formData.symbol}
                onChange={handleChange}
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
              >
                {AVAILABLE_SYMBOLS.map((symbol) => (
                  <option key={symbol.id} value={symbol.id}>
                    {symbol.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Capital (USDT) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="capital_amount"
                value={formData.capital_amount}
                onChange={handleChange}
                min="1"
                step="0.01"
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Porcentaje de capital a usar (%)
              </label>
              <input
                type="number"
                name="capital_percentage"
                value={formData.capital_percentage}
                onChange={handleChange}
                min="1"
                max="100"
                step="0.1"
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
              />
            </div>
          </div>
        );
      
      case "signals":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Señales a escuchar <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="rsi_signal"
                    checked={formData.rsi_signal}
                    onChange={handleChange}
                    className="h-5 w-5 text-blue-600 rounded"
                  />
                  <span className="ml-2 text-white">RSI (Índice de Fuerza Relativa)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="stochastic_signal"
                    checked={formData.stochastic_signal}
                    onChange={handleChange}
                    className="h-5 w-5 text-blue-600 rounded"
                  />
                  <span className="ml-2 text-white">Estocástico</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="ema_signal"
                    checked={formData.ema_signal}
                    onChange={handleChange}
                    className="h-5 w-5 text-blue-600 rounded"
                  />
                  <span className="ml-2 text-white">EMA (Media Móvil Exponencial)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="macd_signal"
                    checked={formData.macd_signal}
                    onChange={handleChange}
                    className="h-5 w-5 text-blue-600 rounded"
                  />
                  <span className="ml-2 text-white">MACD</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="bollinger_signal"
                    checked={formData.bollinger_signal}
                    onChange={handleChange}
                    className="h-5 w-5 text-blue-600 rounded"
                  />
                  <span className="ml-2 text-white">Bandas de Bollinger</span>
                </label>
              </div>
              <p className="text-xs text-gray-400 mt-2">Selecciona al menos una señal para el bot.</p>
            </div>
          </div>
        );

      case "risk":
        return (
          <div className="space-y-4">
            {/* Stop Loss */}
            <div className="p-4 bg-gray-700 rounded-lg">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-medium text-white">Stop Loss</h3>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="stop_loss_enabled"
                    checked={formData.stop_loss_enabled}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              
              {formData.stop_loss_enabled && (
                <div className="mt-2">
                  <label className="block text-sm text-gray-400 mb-1">
                    Porcentaje de Stop Loss (%)
                    <span className="text-xs text-gray-500 ml-1">(% de pérdida para activar)</span>
                  </label>
                  <input
                    type="number"
                    name="stop_loss_percentage"
                    value={formData.stop_loss_percentage}
                    onChange={handleChange}
                    min="0.1"
                    max="50"
                    step="0.1"
                    className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white"
                  />
                </div>
              )}
              
              <p className="text-xs text-gray-400 mt-2">
                El stop loss vende automáticamente cuando la pérdida alcanza el porcentaje especificado.
              </p>
            </div>
            
            {/* Trailing Stop */}
            <div className="p-4 bg-gray-700 rounded-lg">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-medium text-white">Trailing Stop</h3>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="trailing_stop_enabled"
                    checked={formData.trailing_stop_enabled}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              
              {formData.trailing_stop_enabled && (
                <div className="space-y-3 mt-2">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Porcentaje de Activación (%)
                      <span className="text-xs text-gray-500 ml-1">(beneficio % para activar)</span>
                    </label>
                    <input
                      type="number"
                      name="trailing_stop_activation_percentage"
                      value={formData.trailing_stop_activation_percentage}
                      onChange={handleChange}
                      min="0.1"
                      max="50"
                      step="0.1"
                      className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Porcentaje de Trailing Stop (%)
                      <span className="text-xs text-gray-500 ml-1">(% de retroceso)</span>
                    </label>
                    <input
                      type="number"
                      name="trailing_stop_percentage"
                      value={formData.trailing_stop_percentage}
                      onChange={handleChange}
                      min="0.1"
                      max="50"
                      step="0.1"
                      className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
              
              <p className="text-xs text-gray-400 mt-2">
                El trailing stop sigue el precio mientras sube y vende si retrocede el porcentaje especificado desde el máximo.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-md w-full flex flex-col max-h-[90vh]">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-white">
              Crear nuevo bot simple
            </h2>
            {/* Mostrar modo de creación */}
            {userProfile && (
              <div className={`mt-1 px-2 py-1 rounded text-xs inline-block ${
                userProfile.mode_testnet
                  ? 'bg-purple-600/20 text-purple-400 border border-purple-600/50'
                  : 'bg-red-600/20 text-red-400 border border-red-600/50'
              }`}>
                Se creará en modo {userProfile.mode_testnet ? 'Testnet' : 'Real'}
              </div>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              ></path>
            </svg>
          </button>
        </div>

        {/* Navegación de pestañas */}
        {!success && (
          <div className="px-6 pt-4">
            <div className="flex border-b border-gray-700">
              <button
                onClick={() => setActiveTab("basic")}
                className={`py-2 px-4 text-sm font-medium ${
                  activeTab === "basic"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Información Básica
              </button>
              <button
                onClick={() => setActiveTab("signals")}
                className={`py-2 px-4 text-sm font-medium ${
                  activeTab === "signals"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Señales
              </button>
              <button
                onClick={() => setActiveTab("risk")}
                className={`py-2 px-4 text-sm font-medium ${
                  activeTab === "risk"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Control de Riesgo
              </button>
            </div>
          </div>
        )}

        {/* Cuerpo del modal */}
        <div className="flex-grow p-6 overflow-y-auto">
          {success ? (
            <div className="bg-green-600/20 border border-green-500 text-green-300 p-4 rounded-lg mb-4 text-center">
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                className="h-12 w-12 mx-auto mb-2 text-green-400" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-lg font-medium">¡Bot creado con éxito!</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {renderTabContent()}

              {/* Botón de envío */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full mt-6 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 ${
                  isLoading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                    Creando...
                  </div>
                ) : (
                  "Crear bot"
                )}
              </button>
            </form>
          )}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-700 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-md"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimpleBotCreationModal;
