"use client";

import React, { useState, useEffect } from "react";
import { getBot, updateBot, BotCreationData, TradingBot } from "@/services/botService";

interface BotEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBotUpdated: () => void; // Callback para recargar la lista después de actualizar un bot
  botId: number | null;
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

// Intervalos de tiempo disponibles
const TIME_INTERVALS = [
  { id: "1", name: "1 minuto" },
  { id: "5", name: "5 minutos" },
  { id: "15", name: "15 minutos" },
  { id: "60", name: "1 hora" },
  { id: "240", name: "4 horas" },
  { id: "D", name: "1 día" },
];

// Tipos de estrategia
const STRATEGY_TYPES = [
  { id: "momentum_based", name: "Momentum" },
  { id: "trend_following", name: "Tendencia" },
  { id: "mean_reversion", name: "Reversión a la media" },
  { id: "breakout", name: "Ruptura" },
];

// Métodos de sizing de posición
const POSITION_SIZING_METHODS = [
  { id: "fixed", name: "Fijo (cantidad específica)" },
  { id: "percentage", name: "Porcentaje del capital" },
  { id: "risk_based", name: "Basado en riesgo" },
  { id: "kelly_criterion", name: "Criterio de Kelly" },
];

const BotEditModal: React.FC<BotEditModalProps> = ({
  isOpen,
  onClose,
  onBotUpdated,
  botId,
}) => {
  // Estado para controlar qué sección está activa
  const [activeSection, setActiveSection] = useState<string>("basic");

  // Estado para almacenar la configuración del bot
  const [formData, setFormData] = useState<BotCreationData>({
    name: "",
    symbol: "BTCUSDT",
    interval: "60",
    strategy_type: "momentum_based",
    capital_allocation: 1000,
    max_trades_per_day: 5,
    auto_trade: false,
    indicators: {
      rsi: {
        enabled: true,
        buy_threshold: 30,
        sell_threshold: 70,
        period: 14,
        weight: 2.0
      },
      stochastic: {
        enabled: false,
        k_period: 14,
        d_period: 3,
        slowing: 3,
        buy_threshold: 20,
        sell_threshold: 80,
        weight: 1.0
      },
      ema: {
        enabled: true,
        short_period: 9,
        medium_period: 21,
        long_period: 50,
        very_long_period: 200,
        weight: 1.5
      },
      macd: {
        enabled: false,
        fast_period: 12,
        slow_period: 26,
        signal_period: 9,
        weight: 1.0
      },
      bollinger: {
        enabled: false,
        period: 20,
        standard_deviation: 2.0,
        weight: 1.0
      },
      atr: {
        enabled: true,
        period: 14,
        multiplier: 2.0,
        weight: 0.5
      },
      obv: {
        enabled: false,
        threshold: 0,
        weight: 0.5
      }
    },
    trade_settings: {
      position_sizing_method: "risk_based",
      max_position_size: 100,
      take_profit_percentage: 3.0,
      stop_loss_percentage: 1.5,
      trailing_stop_enabled: false,
      trailing_stop_percentage: 0.5,
      risk_reward_ratio_threshold: 2.0,
      risk_per_trade: 1.0
    },
    market_conditions: {
      trade_in_uptrend: true,
      trade_in_downtrend: false,
      trade_in_sideways: true,
      min_volatility: 0.5,
      max_volatility: 5.0,
      min_volume: 1000000
    }
  });

  // Estado para el envío del formulario y carga de datos
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Cargar datos del bot cuando se abre el modal
  useEffect(() => {
    if (isOpen && botId) {
      setActiveSection("basic");
      setError(null);
      setSuccess(false);
      loadBotData();
    }
  }, [isOpen, botId]);

  // Cargar los datos del bot
  const loadBotData = async () => {
    if (!botId) return;
    
    setIsDataLoading(true);
    try {
      const bot = await getBot(botId);
      
      // Inicializar el formulario con los datos del bot
      const botData = {
        name: bot.name,
        symbol: bot.symbol,
        interval: bot.interval,
        strategy_type: bot.strategy_type,
        capital_allocation: typeof bot.capital_allocation === 'string' ? 
          parseFloat(bot.capital_allocation) : bot.capital_allocation,
        max_trades_per_day: bot.max_trades_per_day || 5,
        auto_trade: bot.auto_trade,
        indicators: bot.indicators || {},
        trade_settings: bot.trade_settings || {},
        market_conditions: bot.market_conditions || {}
      } as BotCreationData;
      
      setFormData(botData);
    } catch (err) {
      console.error("Error al cargar los datos del bot:", err);
      setError(
        err instanceof Error 
          ? err.message 
          : "Error desconocido al cargar los datos del bot"
      );
    } finally {
      setIsDataLoading(false);
    }
  };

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

  // Manejador para indicadores
  const handleIndicatorChange = (indicator: string, field: string, value: any) => {
    // Asegurarnos de que formData.indicators exista
    const currentIndicators = formData.indicators || {};
    
    setFormData({
      ...formData,
      indicators: {
        ...currentIndicators,
        [indicator]: {
          ...(currentIndicators[indicator] || {}),
          [field]: field === 'enabled' 
            ? value 
            : (typeof value === 'string' ? parseFloat(value) || 0 : value)
        }
      }
    });
  };

  // Manejador para configuraciones de trading
  const handleTradeSettingsChange = (field: string, value: any) => {
    // Asegurarnos de que formData.trade_settings exista
    const currentTradeSettings = formData.trade_settings || {};
    
    setFormData({
      ...formData,
      trade_settings: {
        ...currentTradeSettings,
        [field]: field === 'trailing_stop_enabled' 
          ? value 
          : (typeof value === 'string' ? parseFloat(value) || 0 : value)
      }
    });
  };

  // Manejador para condiciones de mercado
  const handleMarketConditionsChange = (field: string, value: any) => {
    // Asegurarnos de que formData.market_conditions exista
    const currentMarketConditions = formData.market_conditions || {};
    
    setFormData({
      ...formData,
      market_conditions: {
        ...currentMarketConditions,
        [field]: typeof value === 'string' && field !== 'trade_in_uptrend' && field !== 'trade_in_downtrend' && field !== 'trade_in_sideways'
          ? parseFloat(value) || 0 
          : value
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botId) return;
    
    setIsLoading(true);
    setError(null);

    try {
      // Validar datos mínimos
      if (!formData.name) {
        throw new Error("El nombre del bot es obligatorio");
      }

      if (formData.capital_allocation <= 0) {
        throw new Error("El capital debe ser mayor que 0");
      }

      await updateBot(botId, formData);
      setSuccess(true);
      onBotUpdated(); // Recargar la lista de bots
      
      // Cerrar el modal después de un breve retraso para mostrar el éxito
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Error al actualizar el bot:", err);
      setError(
        err instanceof Error 
          ? err.message 
          : "Error desconocido al actualizar el bot"
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  // Renderizar el contenido según la sección activa, similar al BotCreationModal
  const renderSectionContent = () => {
    // Asegurarnos de que los objetos existen
    const indicators = formData.indicators || {};
    const trade_settings = formData.trade_settings || {};
    const market_conditions = formData.market_conditions || {};
    
    switch (activeSection) {
      case "basic":
        // Contenido de la sección básica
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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Intervalo de tiempo
                </label>
                <select
                  name="interval"
                  value={formData.interval}
                  onChange={handleChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                >
                  {TIME_INTERVALS.map((interval) => (
                    <option key={interval.id} value={interval.id}>
                      {interval.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Tipo de estrategia
                </label>
                <select
                  name="strategy_type"
                  value={formData.strategy_type}
                  onChange={handleChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                >
                  {STRATEGY_TYPES.map((strategy) => (
                    <option key={strategy.id} value={strategy.id}>
                      {strategy.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Capital asignado <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="capital_allocation"
                  value={formData.capital_allocation}
                  onChange={handleChange}
                  min="1"
                  step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Máx. operaciones diarias
                </label>
                <input
                  type="number"
                  name="max_trades_per_day"
                  value={formData.max_trades_per_day || 5}
                  onChange={handleChange}
                  min="1"
                  max="100"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="auto_trade"
                name="auto_trade"
                checked={formData.auto_trade}
                onChange={(e) => handleChange(e)}
                className="h-5 w-5 text-blue-600 rounded"
              />
              <label htmlFor="auto_trade" className="ml-2 text-white">
                Auto-trading (ejecuta operaciones automáticamente)
              </label>
            </div>
          </div>
        );
        
      // Otras secciones similares al BotCreationModal...
      case "indicators":
        // Sección de indicadores (mismo código que el BotCreationModal)
        // ...
        
      case "trading":
        // Sección de trading (mismo código que el BotCreationModal)
        // ...
        
      case "market":
        // Sección de mercado (mismo código que el BotCreationModal)
        // ...
        
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-xl w-full flex flex-col max-h-[90vh]">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">
            Editar bot de trading
          </h2>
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

        {/* Navegación por pestañas */}
        {!success && (
          <div className="px-6 pt-4">
            <div className="flex border-b border-gray-700">
              <button
                className={`py-2 px-4 text-sm font-medium ${
                  activeSection === "basic"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => setActiveSection("basic")}
              >
                Básico
              </button>
              <button
                className={`py-2 px-4 text-sm font-medium ${
                  activeSection === "indicators"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => setActiveSection("indicators")}
              >
                Indicadores
              </button>
              <button
                className={`py-2 px-4 text-sm font-medium ${
                  activeSection === "trading"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => setActiveSection("trading")}
              >
                Trading
              </button>
              <button
                className={`py-2 px-4 text-sm font-medium ${
                  activeSection === "market"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => setActiveSection("market")}
              >
                Mercado
              </button>
            </div>
          </div>
        )}

        {/* Cuerpo del modal */}
        <div className="flex-grow p-6 overflow-y-auto">
          {isDataLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-400">Cargando datos del bot...</span>
            </div>
          ) : success ? (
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
              <p className="text-lg font-medium">¡Bot actualizado con éxito!</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {/* Contenido de la sección activa */}
              {renderSectionContent()}

              {/* Botón de envío */}
              <div className="mt-6 flex flex-col gap-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 ${
                    isLoading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                      Actualizando...
                    </div>
                  ) : (
                    "Guardar cambios"
                  )}
                </button>

                {/* Navegación entre secciones */}
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSection === "indicators") setActiveSection("basic");
                      else if (activeSection === "trading") setActiveSection("indicators");
                      else if (activeSection === "market") setActiveSection("trading");
                    }}
                    className={`px-4 py-2 text-gray-400 hover:text-white rounded-md ${
                      activeSection === "basic" ? "invisible" : ""
                    }`}
                  >
                    &larr; Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSection === "basic") setActiveSection("indicators");
                      else if (activeSection === "indicators") setActiveSection("trading");
                      else if (activeSection === "trading") setActiveSection("market");
                    }}
                    className={`px-4 py-2 text-gray-400 hover:text-white rounded-md ${
                      activeSection === "market" ? "invisible" : ""
                    }`}
                  >
                    Siguiente &rarr;
                  </button>
                </div>
              </div>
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

export default BotEditModal;
