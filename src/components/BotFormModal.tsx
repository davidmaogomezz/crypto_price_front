"use client";

import React, { useState, useEffect } from "react";
import { createBot, getBot, updateBot, BotCreationData } from "@/services/botService";

interface BotFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void; // Callback para recargar la lista después de operación exitosa
  botId?: number | null; // Si se proporciona, estamos en modo edición
  mode: 'create' | 'edit';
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

// Estado inicial por defecto para un nuevo bot
const DEFAULT_BOT_DATA: BotCreationData = {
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
};

const BotFormModal: React.FC<BotFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  botId,
  mode
}) => {
  // Estado para controlar qué sección está activa
  const [activeSection, setActiveSection] = useState<string>("basic");
  
  // Estado para almacenar la configuración del bot
  const [formData, setFormData] = useState<BotCreationData>({ ...DEFAULT_BOT_DATA });

  // Estado para el envío del formulario y carga de datos
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Resetear el formulario cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      setActiveSection("basic");
      setError(null);
      setSuccess(false);

      if (mode === 'edit' && botId) {
        loadBotData(botId);
      } else {
        // En modo crear, establecer valores por defecto
        setFormData({ ...DEFAULT_BOT_DATA });
      }
    }
  }, [isOpen, botId, mode]);

  // Cargar datos del bot para edición
  const loadBotData = async (id: number) => {
    setIsDataLoading(true);
    try {
      const bot = await getBot(id);
      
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  // Enviar el formulario (crear o actualizar)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      // Crear o actualizar según el modo
      if (mode === 'edit' && botId) {
        await updateBot(botId, formData);
      } else {
        await createBot(formData);
      }
      
      setSuccess(true);
      onSuccess(); // Llamar al callback de éxito
      
      // Cerrar el modal después de un breve retraso para mostrar el éxito
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error(`Error al ${mode === 'create' ? 'crear' : 'actualizar'} el bot:`, err);
      setError(
        err instanceof Error 
          ? err.message 
          : `Error desconocido al ${mode === 'create' ? 'crear' : 'actualizar'} el bot`
      );
    } finally {
      setIsLoading(false);
    }
  };

  // No mostrar el modal si no está abierto
  if (!isOpen) return null;

  // Renderizar el contenido según la sección activa
  const renderSectionContent = () => {
    // Asegurarnos de que los objetos existen
    const indicators = formData.indicators || {};
    const trade_settings = formData.trade_settings || {};
    const market_conditions = formData.market_conditions || {};
    
    // Crear una función auxiliar para garantizar que los valores nunca sean null o undefined
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ensureValidValue = (value: any, defaultValue: number = 0): number => {
      if (value === null || value === undefined) return defaultValue;
      return typeof value === 'string' ? parseFloat(value) || defaultValue : value;
    };

    switch (activeSection) {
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
      
      case "indicators":
        return (
          <div className="space-y-6">
            {/* RSI */}
            <div className="border-b border-gray-700 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">RSI (Índice de Fuerza Relativa)</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="rsi-enabled"
                    checked={indicators.rsi?.enabled || false}
                    onChange={(e) => handleIndicatorChange('rsi', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="rsi-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.rsi?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Umbral compra (&lt;)
                    </label>
                    <input
                      type="number"
                      value={indicators.rsi.buy_threshold}
                      onChange={(e) => handleIndicatorChange('rsi', 'buy_threshold', e.target.value)}
                      min="0"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Umbral venta (&gt;)
                    </label>
                    <input
                      type="number"
                      value={indicators.rsi.sell_threshold}
                      onChange={(e) => handleIndicatorChange('rsi', 'sell_threshold', e.target.value)}
                      min="0"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo
                    </label>
                    <input
                      type="number"
                      value={indicators.rsi.period}
                      onChange={(e) => handleIndicatorChange('rsi', 'period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.rsi.weight}
                      onChange={(e) => handleIndicatorChange('rsi', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* EMA */}
            <div className="border-b border-gray-700 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">EMA (Media Móvil Exponencial)</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="ema-enabled"
                    checked={indicators.ema?.enabled || false}
                    onChange={(e) => handleIndicatorChange('ema', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="ema-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.ema?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo corto
                    </label>
                    <input
                      type="number"
                      value={indicators.ema.short_period}
                      onChange={(e) => handleIndicatorChange('ema', 'short_period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo medio
                    </label>
                    <input
                      type="number"
                      value={indicators.ema.medium_period}
                      onChange={(e) => handleIndicatorChange('ema', 'medium_period', e.target.value)}
                      min="1"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo largo
                    </label>
                    <input
                      type="number"
                      value={indicators.ema.long_period}
                      onChange={(e) => handleIndicatorChange('ema', 'long_period', e.target.value)}
                      min="1"
                      max="200"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo muy largo
                    </label>
                    <input
                      type="number"
                      value={indicators.ema.very_long_period}
                      onChange={(e) => handleIndicatorChange('ema', 'very_long_period', e.target.value)}
                      min="1"
                      max="500"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.ema.weight}
                      onChange={(e) => handleIndicatorChange('ema', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Bandas de Bollinger */}
            <div className="border-b border-gray-700 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">Bandas de Bollinger</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="bollinger-enabled"
                    checked={indicators.bollinger?.enabled || false}
                    onChange={(e) => handleIndicatorChange('bollinger', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="bollinger-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.bollinger?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo
                    </label>
                    <input
                      type="number"
                      value={indicators.bollinger.period}
                      onChange={(e) => handleIndicatorChange('bollinger', 'period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Desviación estándar
                    </label>
                    <input
                      type="number"
                      value={indicators.bollinger.standard_deviation}
                      onChange={(e) => handleIndicatorChange('bollinger', 'standard_deviation', e.target.value)}
                      min="0.1"
                      max="5"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.bollinger.weight}
                      onChange={(e) => handleIndicatorChange('bollinger', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* MACD */}
            <div className="border-b border-gray-700 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">MACD</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="macd-enabled"
                    checked={indicators.macd?.enabled || false}
                    onChange={(e) => handleIndicatorChange('macd', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="macd-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.macd?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo rápido
                    </label>
                    <input
                      type="number"
                      value={indicators.macd.fast_period}
                      onChange={(e) => handleIndicatorChange('macd', 'fast_period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo lento
                    </label>
                    <input
                      type="number"
                      value={indicators.macd.slow_period}
                      onChange={(e) => handleIndicatorChange('macd', 'slow_period', e.target.value)}
                      min="1"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo señal
                    </label>
                    <input
                      type="number"
                      value={indicators.macd.signal_period}
                      onChange={(e) => handleIndicatorChange('macd', 'signal_period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.macd.weight}
                      onChange={(e) => handleIndicatorChange('macd', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Estocástico */}
            <div className="border-b border-gray-700 pb-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">Estocástico</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="stochastic-enabled"
                    checked={indicators.stochastic?.enabled || false}
                    onChange={(e) => handleIndicatorChange('stochastic', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="stochastic-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.stochastic?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo K
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.k_period}
                      onChange={(e) => handleIndicatorChange('stochastic', 'k_period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo D
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.d_period}
                      onChange={(e) => handleIndicatorChange('stochastic', 'd_period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Slowing
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.slowing}
                      onChange={(e) => handleIndicatorChange('stochastic', 'slowing', e.target.value)}
                      min="1"
                      max="10"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Umbral compra (&lt;)
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.buy_threshold}
                      onChange={(e) => handleIndicatorChange('stochastic', 'buy_threshold', e.target.value)}
                      min="0"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Umbral venta (&gt;)
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.sell_threshold}
                      onChange={(e) => handleIndicatorChange('stochastic', 'sell_threshold', e.target.value)}
                      min="0"
                      max="100"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.stochastic.weight}
                      onChange={(e) => handleIndicatorChange('stochastic', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ATR */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-white font-medium">ATR (Rango Promedio Verdadero)</h4>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="atr-enabled"
                    checked={indicators.atr?.enabled || false}
                    onChange={(e) => handleIndicatorChange('atr', 'enabled', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="atr-enabled" className="ml-2 text-sm text-gray-300">
                    Activado
                  </label>
                </div>
              </div>
              
              {indicators.atr?.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Periodo
                    </label>
                    <input
                      type="number"
                      value={indicators.atr.period}
                      onChange={(e) => handleIndicatorChange('atr', 'period', e.target.value)}
                      min="1"
                      max="50"
                      step="1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Multiplicador
                    </label>
                    <input
                      type="number"
                      value={indicators.atr.multiplier}
                      onChange={(e) => handleIndicatorChange('atr', 'multiplier', e.target.value)}
                      min="0.1"
                      max="5"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Peso (0-3)
                    </label>
                    <input
                      type="number"
                      value={indicators.atr.weight}
                      onChange={(e) => handleIndicatorChange('atr', 'weight', e.target.value)}
                      min="0"
                      max="3"
                      step="0.1"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      
      case "trading":
        return (
          <div className="space-y-6">
            {/* Método de sizing de posición */}
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-1">
                Método de cálculo de posición
              </label>
              <select
                value={trade_settings.position_sizing_method}
                onChange={(e) => handleTradeSettingsChange('position_sizing_method', e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
              >
                {POSITION_SIZING_METHODS.map(method => (
                  <option key={method.id} value={method.id}>{method.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Tamaño máximo de posición
                </label>
                <input
                  type="number"
                  value={trade_settings.max_position_size}
                  onChange={(e) => handleTradeSettingsChange('max_position_size', e.target.value)}
                  min="0"
                  step="0.01"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Riesgo por operación (%)
                </label>
                <input
                  type="number"
                  value={trade_settings.risk_per_trade}
                  onChange={(e) => handleTradeSettingsChange('risk_per_trade', e.target.value)}
                  min="0.1"
                  max="10"
                  step="0.1"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Take profit (%)
                </label>
                <input
                  type="number"
                  value={trade_settings.take_profit_percentage}
                  onChange={(e) => handleTradeSettingsChange('take_profit_percentage', e.target.value)}
                  min="0"
                  step="0.1"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Stop loss (%)
                </label>
                <input
                  type="number"
                  value={trade_settings.stop_loss_percentage}
                  onChange={(e) => handleTradeSettingsChange('stop_loss_percentage', e.target.value)}
                  min="0"
                  step="0.1"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-400 mb-1">
                  Ratio riesgo/beneficio mínimo
                </label>
                <input
                  type="number"
                  value={trade_settings.risk_reward_ratio_threshold}
                  onChange={(e) => handleTradeSettingsChange('risk_reward_ratio_threshold', e.target.value)}
                  min="0.1"
                  step="0.1"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="border-t border-gray-700 pt-4">
              <div className="flex items-center mb-3">
                <input
                  type="checkbox"
                  id="trailing_stop_enabled"
                  checked={trade_settings.trailing_stop_enabled}
                  onChange={(e) => handleTradeSettingsChange('trailing_stop_enabled', e.target.checked)}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <label htmlFor="trailing_stop_enabled" className="ml-2 text-white text-sm">
                  Habilitar trailing stop
                </label>
              </div>

              {trade_settings.trailing_stop_enabled && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Trailing stop (%)
                  </label>
                  <input
                    type="number"
                    value={trade_settings.trailing_stop_percentage}
                    onChange={(e) => handleTradeSettingsChange('trailing_stop_percentage', e.target.value)}
                    min="0.1"
                    max="10"
                    step="0.1"
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                </div>
              )}
            </div>
          </div>
        );
        
      case "market":
        return (
          <div className="space-y-4">
            <div className="mb-4">
              <h4 className="text-white font-medium mb-3">Condiciones de tendencia</h4>
              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="trade_in_uptrend"
                    checked={!!market_conditions.trade_in_uptrend}
                    onChange={(e) => handleMarketConditionsChange('trade_in_uptrend', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="trade_in_uptrend" className="ml-2 text-white text-sm">
                    Operar en tendencia alcista
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="trade_in_downtrend"
                    checked={!!market_conditions.trade_in_downtrend}
                    onChange={(e) => handleMarketConditionsChange('trade_in_downtrend', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="trade_in_downtrend" className="ml-2 text-white text-sm">
                    Operar en tendencia bajista
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="trade_in_sideways"
                    checked={!!market_conditions.trade_in_sideways}
                    onChange={(e) => handleMarketConditionsChange('trade_in_sideways', e.target.checked)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                  <label htmlFor="trade_in_sideways" className="ml-2 text-white text-sm">
                    Operar en mercado lateral
                  </label>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-700 pt-4">
              <h4 className="text-white font-medium mb-3">Filtros de volatilidad y volumen</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Volatilidad mínima (%)
                  </label>
                  <input
                    type="number"
                    value={ensureValidValue(market_conditions.min_volatility, 0.5)}
                    onChange={(e) => handleMarketConditionsChange('min_volatility', e.target.value)}
                    min="0"
                    step="0.1"
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Volatilidad máxima (%)
                  </label>
                  <input
                    type="number"
                    value={ensureValidValue(market_conditions.max_volatility, 5.0)}
                    onChange={(e) => handleMarketConditionsChange('max_volatility', e.target.value)}
                    min="0"
                    step="0.1"
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm text-gray-400 mb-1">
                    Volumen mínimo (USD)
                  </label>
                  <input
                    type="number"
                    value={ensureValidValue(market_conditions.min_volume, 1000000)}
                    onChange={(e) => handleMarketConditionsChange('min_volume', e.target.value)}
                    min="0"
                    step="1000"
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        );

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
            {mode === 'create' ? "Crear nuevo bot de trading" : "Editar bot de trading"}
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
              <p className="text-lg font-medium">
                ¡Bot {mode === 'create' ? 'creado' : 'actualizado'} con éxito!
              </p>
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
                      {mode === 'create' ? "Creando..." : "Actualizando..."}
                    </div>
                  ) : (
                    mode === 'create' ? "Crear bot" : "Guardar cambios"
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

export default BotFormModal;
