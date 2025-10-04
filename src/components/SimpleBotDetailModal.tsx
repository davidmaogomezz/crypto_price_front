"use client";

import React, { useState, useEffect } from "react";
import {
  SimpleBot,
  SimpleBotTransaction,
  SimpleBotBalance,
  updateSimpleBot,
  getSimpleBotTransactions,
  getSimpleBotBalance,
} from "@/services/simpleBotService";
import { useAlerts } from "@/contexts/AlertContext";

interface SimpleBotDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  bot: SimpleBot;
  onBotUpdated: () => void;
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

const SimpleBotDetailModal: React.FC<SimpleBotDetailModalProps> = ({
  isOpen,
  onClose,
  bot,
  onBotUpdated,
}) => {
  const { showSuccess, showError } = useAlerts();

  // Estado para manejar las pestañas
  const [activeTab, setActiveTab] = useState("info");

  // Estado para el formulario de edición
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: bot.name,
    symbol: bot.symbol,
    capital_amount: Number(bot.capital_amount),
    capital_percentage: Number(bot.capital_percentage),
    rsi_signal: bot.rsi_signal,
    stochastic_signal: bot.stochastic_signal,
    ema_signal: bot.ema_signal,
    macd_signal: bot.macd_signal,
    bollinger_signal: bot.bollinger_signal,
    // Campos para stop loss y trailing stop
    stop_loss_enabled: bot.stop_loss_enabled || false,
    stop_loss_percentage: Number(bot.stop_loss_percentage) || 2.0,
    trailing_stop_enabled: bot.trailing_stop_enabled || false,
    trailing_stop_percentage: Number(bot.trailing_stop_percentage) || 1.0,
    trailing_stop_activation_percentage:
      Number(bot.trailing_stop_activation_percentage) || 0.5,
  });

  // Estados para las transacciones y balance
  const [transactions, setTransactions] = useState<SimpleBotTransaction[]>([]);
  const [balance, setBalance] = useState<SimpleBotBalance | null>(null);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  // Estados para paginación de transacciones
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);

  // Estados para filtros de transacciones
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");

  // Estado para envío del formulario
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Efecto para cargar datos cuando cambia la pestaña activa
  useEffect(() => {
    if (!isOpen) return;

    if (activeTab === "transactions") {
      loadTransactions();
    } else if (activeTab === "balance") {
      loadBalance();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeTab, currentPage, statusFilter, typeFilter, bot.id]);

  // Función para cargar transacciones
  const loadTransactions = async () => {
    try {
      setIsLoadingTransactions(true);
      setTransactionError(null);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const filters: any = {};
      if (statusFilter) filters.status = statusFilter;
      if (typeFilter) filters.transaction_type = typeFilter;

      const response = await getSimpleBotTransactions(
        bot.id,
        currentPage,
        10,
        filters
      );

      setTransactions(response.data);
      setTotalPages(response.metadata.pages);
      setTotalTransactions(response.metadata.count);
    } catch (err) {
      console.error("Error al cargar las transacciones:", err);
      setTransactionError("Error al cargar las transacciones del bot");
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  // Función para cargar balance
  const loadBalance = async () => {
    try {
      setIsLoadingBalance(true);
      setBalanceError(null);

      const response = await getSimpleBotBalance(bot.id);
      setBalance(response);
    } catch (err) {
      console.error("Error al cargar el balance:", err);
      setBalanceError("Error al cargar el balance del bot");
    } finally {
      setIsLoadingBalance(false);
    }
  };

  // Manejador para inputs del formulario
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));
    } else if (type === "number") {
      setFormData((prev) => ({
        ...prev,
        [name]: parseFloat(value) || 0,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  // Función para manejar el envío del formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      setError(null);

      // Validaciones
      if (!formData.name.trim()) {
        throw new Error("El nombre del bot es obligatorio");
      }

      if (formData.capital_amount <= 0) {
        throw new Error("El capital debe ser mayor que 0");
      }

      if (
        !formData.rsi_signal &&
        !formData.stochastic_signal &&
        !formData.ema_signal &&
        !formData.macd_signal &&
        !formData.bollinger_signal
      ) {
        throw new Error("Debe seleccionar al menos una señal");
      }

      // Validaciones para stop loss y trailing stop
      if (formData.stop_loss_enabled && formData.stop_loss_percentage <= 0) {
        throw new Error("El porcentaje de stop loss debe ser mayor que 0");
      }

      if (formData.trailing_stop_enabled) {
        if (formData.trailing_stop_percentage <= 0) {
          throw new Error(
            "El porcentaje de trailing stop debe ser mayor que 0"
          );
        }
        if (formData.trailing_stop_activation_percentage <= 0) {
          throw new Error(
            "El porcentaje de activación de trailing stop debe ser mayor que 0"
          );
        }
      }

      // Enviar datos
      await updateSimpleBot(bot.id, formData);

      // Mostrar mensaje de éxito
      showSuccess("Bot actualizado correctamente");
      setIsEditing(false);
      onBotUpdated();
    } catch (err) {
      console.error("Error al actualizar el bot:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Error al actualizar el bot";
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancelar edición
  const handleCancelEdit = () => {
    setFormData({
      name: bot.name,
      symbol: bot.symbol,
      capital_amount: Number(bot.capital_amount),
      capital_percentage: Number(bot.capital_percentage),
      rsi_signal: bot.rsi_signal,
      stochastic_signal: bot.stochastic_signal,
      ema_signal: bot.ema_signal,
      macd_signal: bot.macd_signal,
      bollinger_signal: bot.bollinger_signal,
      stop_loss_enabled: bot.stop_loss_enabled || false,
      stop_loss_percentage: Number(bot.stop_loss_percentage) || 2.0,
      trailing_stop_enabled: bot.trailing_stop_enabled || false,
      trailing_stop_percentage: Number(bot.trailing_stop_percentage) || 1.0,
      trailing_stop_activation_percentage:
        Number(bot.trailing_stop_activation_percentage) || 0.5,
    });
    setIsEditing(false);
    setError(null);
  };

  if (!isOpen) return null;

  // Renderizar contenido según la pestaña activa
  const renderTabContent = () => {
    switch (activeTab) {
      case "info":
        return (
          <div className="space-y-4">
            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Nombre del bot <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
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
                      <span className="ml-2 text-white">
                        RSI (Índice de Fuerza Relativa)
                      </span>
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
                      <span className="ml-2 text-white">
                        EMA (Media Móvil Exponencial)
                      </span>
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
                      <span className="ml-2 text-white">
                        Bandas de Bollinger
                      </span>
                    </label>
                  </div>
                </div>

                {/* Stop Loss */}
                <div className="p-4 bg-gray-700 rounded-lg">
                  <h3 className="text-lg font-medium text-white mb-3">
                    Configuración de Stop Loss
                  </h3>

                  <div className="space-y-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="stop_loss_enabled"
                        checked={formData.stop_loss_enabled}
                        onChange={handleChange}
                        className="h-5 w-5 text-blue-600 rounded"
                      />
                      <span className="ml-2 text-white">Activar Stop Loss</span>
                    </label>

                    {formData.stop_loss_enabled && (
                      <div>
                        <label className="block text-sm text-gray-400 mb-1">
                          Porcentaje de Stop Loss (%)
                          <span className="text-xs text-gray-500 ml-1">
                            (% de pérdida para activar)
                          </span>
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
                  </div>
                </div>

                {/* Trailing Stop */}
                <div className="p-4 bg-gray-700 rounded-lg">
                  <h3 className="text-lg font-medium text-white mb-3">
                    Configuración de Trailing Stop
                  </h3>

                  <div className="space-y-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="trailing_stop_enabled"
                        checked={formData.trailing_stop_enabled}
                        onChange={handleChange}
                        className="h-5 w-5 text-blue-600 rounded"
                      />
                      <span className="ml-2 text-white">
                        Activar Trailing Stop
                      </span>
                    </label>

                    {formData.trailing_stop_enabled && (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm text-gray-400 mb-1">
                            Porcentaje de Activación (%)
                            <span className="text-xs text-gray-500 ml-1">
                              (beneficio % para activar)
                            </span>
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
                            <span className="text-xs text-gray-500 ml-1">
                              (% de retroceso)
                            </span>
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
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center"
                  >
                    {isSubmitting && (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    )}
                    Guardar
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-white">
                    Información del Bot
                  </h3>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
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
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                    Editar
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="bg-gray-700 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm text-gray-400">Nombre</h4>
                        <p className="text-white">{bot.name}</p>
                      </div>

                      <div>
                        <h4 className="text-sm text-gray-400">
                          Par de trading
                        </h4>
                        <p className="text-white">{bot.symbol}</p>
                      </div>

                      <div>
                        <h4 className="text-sm text-gray-400">Capital</h4>
                        <p className="text-white">
                          {typeof bot.capital_amount === "number"
                            ? bot.capital_amount.toFixed(2)
                            : parseFloat(bot.capital_amount as string).toFixed(
                                2
                              )}{" "}
                          USDT
                        </p>
                      </div>

                      <div>
                        <h4 className="text-sm text-gray-400">
                          Porcentaje de capital
                        </h4>
                        <p className="text-white">{bot.capital_percentage}%</p>
                      </div>

                      <div className="col-span-2">
                        <h4 className="text-sm text-gray-400">Estado</h4>
                        <div className="flex items-center mt-1">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              bot.active
                                ? "bg-green-900/30 text-green-400 border border-green-600"
                                : "bg-gray-700 text-gray-400 border border-gray-600"
                            }`}
                          >
                            {bot.active ? "Activo" : "Inactivo"}
                          </span>

                          <span
                            className={`px-2 py-1 rounded-full text-xs ml-2 ${
                              bot.open_position
                                ? "bg-blue-900/30 text-blue-400 border border-blue-600"
                                : "bg-gray-700 text-gray-400 border border-gray-600"
                            }`}
                          >
                            {bot.open_position
                              ? "Posición Abierta"
                              : "Sin Posiciones"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Control de riesgo */}
                  <div className="bg-gray-700 rounded-lg p-4">
                    <h4 className="text-sm text-gray-400 mb-3">
                      Control de Riesgo
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="text-xs text-gray-400 mb-1">
                          Stop Loss
                        </h5>
                        {bot.stop_loss_enabled ? (
                          <div className="flex items-center">
                            <span className="py-1 px-2 bg-red-500/20 text-red-400 text-xs rounded border border-red-400 mr-2">
                              Activado
                            </span>
                            <span className="text-white">
                              {bot.stop_loss_percentage}%
                            </span>
                          </div>
                        ) : (
                          <span className="py-1 px-2 bg-gray-600 text-gray-400 text-xs rounded border border-gray-500">
                            Desactivado
                          </span>
                        )}
                      </div>
                      <div>
                        <h5 className="text-xs text-gray-400 mb-1">
                          Trailing Stop
                        </h5>
                        {bot.trailing_stop_enabled ? (
                          <div className="flex items-center">
                            <span className="py-1 px-2 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-400 mr-2">
                              Activado
                            </span>
                            <div className="text-xs">
                              <span className="text-white">
                                Activa:{" "}
                                {bot.trailing_stop_activation_percentage}%{" "}
                              </span>
                              <span className="text-gray-400">|</span>
                              <span className="text-white">
                                {" "}
                                Trail: {bot.trailing_stop_percentage}%
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="py-1 px-2 bg-gray-600 text-gray-400 text-xs rounded border border-gray-500">
                            Desactivado
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-700 rounded-lg p-4">
                    <h4 className="text-sm text-gray-400 mb-3">
                      Señales Configuradas
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {bot.rsi_signal && (
                        <span className="px-2 py-1 bg-indigo-900/50 text-indigo-300 text-xs rounded border border-indigo-800">
                          RSI
                        </span>
                      )}
                      {bot.stochastic_signal && (
                        <span className="px-2 py-1 bg-green-900/50 text-green-300 text-xs rounded border border-green-800">
                          Estocástico
                        </span>
                      )}
                      {bot.ema_signal && (
                        <span className="px-2 py-1 bg-blue-900/50 text-blue-300 text-xs rounded border border-blue-800">
                          EMA
                        </span>
                      )}
                      {bot.macd_signal && (
                        <span className="px-2 py-1 bg-purple-900/50 text-purple-300 text-xs rounded border border-purple-800">
                          MACD
                        </span>
                      )}
                      {bot.bollinger_signal && (
                        <span className="px-2 py-1 bg-teal-900/50 text-teal-300 text-xs rounded border border-teal-800">
                          Bandas de Bollinger
                        </span>
                      )}
                      {!bot.rsi_signal &&
                        !bot.stochastic_signal &&
                        !bot.ema_signal &&
                        !bot.macd_signal &&
                        !bot.bollinger_signal && (
                          <span className="px-2 py-1 bg-gray-700 text-gray-400 text-xs rounded border border-gray-600">
                            Sin señales configuradas
                          </span>
                        )}
                    </div>
                  </div>

                  <div className="bg-gray-700 rounded-lg p-4">
                    <h4 className="text-sm text-gray-400 mb-3">Estadísticas</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <h5 className="text-xs text-gray-500">
                          Total Operaciones
                        </h5>
                        <p className="text-xl font-semibold text-white">
                          {bot.total_trades}
                        </p>
                      </div>
                      <div>
                        <h5 className="text-xs text-gray-500">
                          Operaciones Ganadas
                        </h5>
                        <p className="text-xl font-semibold text-green-400">
                          {bot.winning_trades}
                        </p>
                      </div>
                      <div>
                        <h5 className="text-xs text-gray-500">
                          Operaciones Perdidas
                        </h5>
                        <p className="text-xl font-semibold text-red-400">
                          {bot.total_trades - bot.winning_trades}
                        </p>
                      </div>
                      <div>
                        <h5 className="text-xs text-gray-500">
                          Beneficio Total
                        </h5>
                        <p
                          className={`text-xl font-semibold ${
                            Number(bot.total_profit) > 0
                              ? "text-green-400"
                              : Number(bot.total_profit) < 0
                              ? "text-red-400"
                              : "text-white"
                          }`}
                        >
                          {Number(bot.total_profit) > 0 && "+"}
                          {typeof bot.total_profit === "number"
                            ? bot.total_profit.toFixed(2)
                            : parseFloat(bot.total_profit as string).toFixed(
                                2
                              )}{" "}
                          USDT
                          <span className="block text-sm">
                            {(() => {
                              const profitValue =
                                typeof bot.total_profit === "number"
                                  ? bot.total_profit
                                  : parseFloat(String(bot.total_profit || 0));

                              const capitalValue =
                                typeof bot.capital_amount === "number"
                                  ? bot.capital_amount
                                  : parseFloat(String(bot.capital_amount || 0));

                              if (capitalValue === 0) return "0%";

                              // Aseguramos que la fórmula sea correcta y no se multiplique por ningún factor adicional
                              const percentage =
                                (profitValue / capitalValue) * 100;
                              return (
                                (percentage > 0 ? "+" : "") +
                                percentage.toFixed(2) +
                                "%"
                              );
                            })()}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-700 rounded-lg p-4">
                    <h4 className="text-sm text-gray-400 mb-1">Creado</h4>
                    <p className="text-white">
                      {new Date(bot.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case "transactions":
        return renderTransactions();

      case "balance":
        return renderBalance();

      default:
        return null;
    }
  };

  // Renderización del contenido de transacciones
  const renderTransactions = () => {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-white">Transacciones</h3>

          <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white"
            >
              <option value="">Todos los tipos</option>
              <option value="buy">Compras</option>
              <option value="sell">Ventas</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white"
            >
              <option value="">Todos los estados</option>
              <option value="completed">Completadas</option>
              <option value="pending">Pendientes</option>
              <option value="failed">Fallidas</option>
            </select>
          </div>
        </div>

        {isLoadingTransactions ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : transactionError ? (
          <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg">
            {transactionError}
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-gray-700 p-4 rounded-lg text-gray-400 text-center">
            No hay transacciones para mostrar
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-300">
                <thead className="text-xs uppercase bg-gray-700 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Fecha</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Precio</th>
                    <th className="px-4 py-3">Cantidad</th>
                    <th className="px-4 py-3">Valor</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 rounded-tr-lg">Beneficio</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-t border-gray-700 hover:bg-gray-700/40"
                    >
                      <td className="px-4 py-3 text-xs">
                        {new Date(transaction.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            transaction.transaction_type === "buy"
                              ? "bg-green-900/30 text-green-400 border border-green-600"
                              : "bg-red-900/30 text-red-400 border border-red-600"
                          }`}
                        >
                          {transaction.transaction_type === "buy"
                            ? "Compra"
                            : "Venta"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {transaction.price
                          ? typeof transaction.price === "number"
                            ? transaction.price.toFixed(4)
                            : parseFloat(String(transaction.price)).toFixed(4)
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        {transaction.amount
                          ? typeof transaction.amount === "number"
                            ? transaction.amount.toFixed(6)
                            : parseFloat(String(transaction.amount)).toFixed(6)
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        {transaction.value
                          ? typeof transaction.value === "number"
                            ? transaction.value.toFixed(2)
                            : parseFloat(String(transaction.value)).toFixed(2)
                          : "-"}{" "}
                        USDT
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            transaction.status === "completed"
                              ? "bg-green-900/30 text-green-400 border border-green-600"
                              : transaction.status === "failed"
                              ? "bg-red-900/30 text-red-400 border border-red-600"
                              : "bg-yellow-900/30 text-yellow-400 border border-yellow-600"
                          }`}
                        >
                          {transaction.status === "completed"
                            ? "Completada"
                            : transaction.status === "failed"
                            ? "Fallida"
                            : "Pendiente"}
                        </span>
                        {transaction.error_message && (
                          <div className="text-xs text-red-400 mt-1">
                            {transaction.error_message}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {transaction.transaction_type === "sell" &&
                        transaction.profit ? (
                          <span
                            className={`${
                              Number(transaction.profit) > 0
                                ? "text-green-400"
                                : Number(transaction.profit) < 0
                                ? "text-red-400"
                                : ""
                            }`}
                          >
                            {Number(transaction.profit) > 0 && "+"}
                            {typeof transaction.profit === "number"
                              ? transaction.profit.toFixed(2)
                              : parseFloat(String(transaction.profit)).toFixed(
                                  2
                                )}{" "}
                            USDT
                            {/* Añadir porcentaje de ganancia si tenemos la transacción relacionada */}
                            {transaction.related_transaction_id && (
                              <div className="text-xs">
                                {(() => {
                                  // Buscamos la transacción de compra relacionada
                                  const buyTx = transactions.find(
                                    (t) =>
                                      t.id ===
                                        transaction.related_transaction_id &&
                                      t.transaction_type === "buy"
                                  );

                                  if (!buyTx || !buyTx.value) return "";

                                  const profitValue =
                                    typeof transaction.profit === "number"
                                      ? transaction.profit
                                      : parseFloat(
                                          String(transaction.profit || 0)
                                        );

                                  const buyValue =
                                    typeof buyTx.value === "number"
                                      ? buyTx.value
                                      : parseFloat(String(buyTx.value || 0));

                                  if (buyValue === 0) return "";

                                  const percentage =
                                    (profitValue / buyValue) * 100;
                                  return (
                                    (percentage > 0 ? "+" : "") +
                                    percentage.toFixed(2) +
                                    "%"
                                  );
                                })()}
                              </div>
                            )}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4">
                <div className="text-sm text-gray-400">
                  Mostrando {transactions.length} de {totalTransactions}{" "}
                  transacciones
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className={`px-3 py-1 rounded ${
                      currentPage === 1
                        ? "bg-gray-700 text-gray-500"
                        : "bg-gray-700 text-white hover:bg-gray-600"
                    }`}
                  >
                    Anterior
                  </button>
                  <span className="px-3 py-1 bg-gray-700 rounded">
                    {currentPage} de {totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className={`px-3 py-1 rounded ${
                      currentPage === totalPages
                        ? "bg-gray-700 text-gray-500"
                        : "bg-gray-700 text-white hover:bg-gray-600"
                    }`}
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  // Renderización del contenido de balance
  const renderBalance = () => {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-white">
            Balance y Rendimiento
          </h3>

          <button
            onClick={loadBalance}
            className="px-3 py-1 bg-gray-700 text-white text-sm rounded hover:bg-gray-600 transition-colors flex items-center gap-1"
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
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Actualizar
          </button>
        </div>

        {isLoadingBalance ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : balanceError ? (
          <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg">
            {balanceError}
          </div>
        ) : balance ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-700 rounded-lg p-4">
                <h4 className="text-sm text-gray-400 mb-2">Capital</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Capital inicial:</span>
                    <span className="text-white">
                      {typeof balance.capital_amount === "number"
                        ? balance.capital_amount.toFixed(2)
                        : parseFloat(
                            String(balance.capital_amount || 0)
                          ).toFixed(2)}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Porcentaje usado:</span>
                    <span className="text-white">
                      {typeof balance.capital_percentage === "number"
                        ? balance.capital_percentage
                        : parseFloat(String(balance.capital_percentage || 0))}
                      %
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">
                      Beneficios acumulados:
                    </span>
                    <span
                      className={`${
                        (typeof balance.total_profit === "number"
                          ? balance.total_profit
                          : parseFloat(String(balance.total_profit || 0))) > 0
                          ? "text-green-400"
                          : (typeof balance.total_profit === "number"
                              ? balance.total_profit
                              : parseFloat(String(balance.total_profit || 0))) <
                            0
                          ? "text-red-400"
                          : "text-white"
                      }`}
                    >
                      {(typeof balance.total_profit === "number"
                        ? balance.total_profit
                        : parseFloat(String(balance.total_profit || 0))) > 0
                        ? "+"
                        : ""}
                      {typeof balance.total_profit === "number"
                        ? balance.total_profit.toFixed(2)
                        : parseFloat(String(balance.total_profit || 0)).toFixed(
                            2
                          )}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Capital disponible:</span>
                    <span className="text-white font-medium">
                      {typeof balance.available_capital === "number"
                        ? balance.available_capital.toFixed(2)
                        : parseFloat(
                            String(balance.available_capital || 0)
                          ).toFixed(2)}{" "}
                      USDT
                      {balance.open_position && (
                        <span className="text-xs text-gray-400 ml-2">
                          (bloqueado en operación)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-gray-300">Capital actual:</span>
                    <span className="text-white">
                      {typeof balance.current_capital === "number"
                        ? balance.current_capital.toFixed(2)
                        : parseFloat(
                            String(balance.current_capital || 0)
                          ).toFixed(2)}{" "}
                      USDT
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-700 rounded-lg p-4">
                <h4 className="text-sm text-gray-400 mb-2">Rendimiento</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">
                      Operaciones completadas:
                    </span>
                    <span className="text-white">{balance.total_trades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Operaciones ganadas:</span>
                    <span className="text-green-400">
                      {balance.winning_trades}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Operaciones perdidas:</span>
                    <span className="text-red-400">
                      {balance.losing_trades}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Ratio de éxito:</span>
                    <span
                      className={`${
                        parseInt(String(balance.win_rate || "0")) > 50
                          ? "text-green-400"
                          : parseInt(String(balance.win_rate || "0")) < 50
                          ? "text-red-400"
                          : "text-white"
                      }`}
                    >
                      {balance.win_rate}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-700 rounded-lg p-4">
              <h4 className="text-sm text-gray-400 mb-3">Beneficio Total</h4>
              <div className="flex flex-col items-center">
                <div
                  className={`text-3xl font-bold ${
                    (typeof balance.total_profit === "number"
                      ? balance.total_profit
                      : parseFloat(String(balance.total_profit || 0))) > 0
                      ? "text-green-400"
                      : (typeof balance.total_profit === "number"
                          ? balance.total_profit
                          : parseFloat(String(balance.total_profit || 0))) < 0
                      ? "text-red-400"
                      : "text-white"
                  }`}
                >
                  {(typeof balance.total_profit === "number"
                    ? balance.total_profit
                    : parseFloat(String(balance.total_profit || 0))) > 0
                    ? "+"
                    : ""}
                  {typeof balance.total_profit === "number"
                    ? balance.total_profit.toFixed(2)
                    : parseFloat(String(balance.total_profit || 0)).toFixed(
                        2
                      )}{" "}
                  USDT
                </div>
                <div
                  className={`text-lg ${
                    (typeof balance.roi_percentage === "number"
                      ? balance.roi_percentage
                      : parseFloat(String(balance.roi_percentage || 0))) > 0
                      ? "text-green-400"
                      : (typeof balance.roi_percentage === "number"
                          ? balance.roi_percentage
                          : parseFloat(String(balance.roi_percentage || 0))) < 0
                      ? "text-red-400"
                      : "text-white"
                  }`}
                >
                  {(typeof balance.roi_percentage === "number"
                    ? balance.roi_percentage
                    : parseFloat(String(balance.roi_percentage || 0))) > 0
                    ? "+"
                    : ""}
                  {typeof balance.roi_percentage === "number"
                    ? balance.roi_percentage.toFixed(2)
                    : parseFloat(String(balance.roi_percentage || 0)).toFixed(
                        2
                      )}
                  %
                </div>
              </div>
            </div>

            {balance.open_position && balance.open_position_data && (
              <div className="bg-gray-700 rounded-lg p-4">
                <h4 className="text-sm text-gray-400 mb-3">Posición Abierta</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Precio de entrada:</span>
                    <span className="text-white">
                      {typeof balance.open_position_data.entry_price ===
                      "number"
                        ? balance.open_position_data.entry_price.toFixed(4)
                        : parseFloat(
                            String(balance.open_position_data.entry_price || 0)
                          ).toFixed(4)}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Cantidad:</span>
                    <span className="text-white">
                      {typeof balance.open_position_data.amount === "number"
                        ? balance.open_position_data.amount.toFixed(6)
                        : parseFloat(
                            String(balance.open_position_data.amount || 0)
                          ).toFixed(6)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Valor inicial:</span>
                    <span className="text-white">
                      {typeof balance.open_position_data.entry_value ===
                      "number"
                        ? balance.open_position_data.entry_value.toFixed(2)
                        : parseFloat(
                            String(balance.open_position_data.entry_value || 0)
                          ).toFixed(2)}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Precio actual:</span>
                    <span className="text-white">
                      {typeof balance.open_position_data.current_price ===
                      "number"
                        ? balance.open_position_data.current_price.toFixed(4)
                        : parseFloat(
                            String(
                              balance.open_position_data.current_price || 0
                            )
                          ).toFixed(4)}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Valor actual:</span>
                    <span className="text-white">
                      {typeof balance.open_position_data.current_value ===
                      "number"
                        ? balance.open_position_data.current_value.toFixed(2)
                        : parseFloat(
                            String(
                              balance.open_position_data.current_value || 0
                            )
                          ).toFixed(2)}{" "}
                      USDT
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-gray-300">P&L no realizado:</span>
                    <div>
                      <span
                        className={`${
                          (typeof balance.open_position_data.unrealized_pnl ===
                          "number"
                            ? balance.open_position_data.unrealized_pnl
                            : parseFloat(
                                String(
                                  balance.open_position_data.unrealized_pnl || 0
                                )
                              )) > 0
                            ? "text-green-400"
                            : (typeof balance.open_position_data
                                .unrealized_pnl === "number"
                                ? balance.open_position_data.unrealized_pnl
                                : parseFloat(
                                    String(
                                      balance.open_position_data
                                        .unrealized_pnl || 0
                                    )
                                  )) < 0
                            ? "text-red-400"
                            : "text-white"
                        }`}
                      >
                        {(typeof balance.open_position_data.unrealized_pnl ===
                        "number"
                          ? balance.open_position_data.unrealized_pnl
                          : parseFloat(
                              String(
                                balance.open_position_data.unrealized_pnl || 0
                              )
                            )) > 0
                          ? "+"
                          : ""}
                        {typeof balance.open_position_data.unrealized_pnl ===
                        "number"
                          ? balance.open_position_data.unrealized_pnl.toFixed(2)
                          : parseFloat(
                              String(
                                balance.open_position_data.unrealized_pnl || 0
                              )
                            ).toFixed(2)}{" "}
                        USDT
                      </span>
                      <span
                        className={`block text-sm ${
                          (typeof balance.open_position_data
                            .unrealized_pnl_percent === "number"
                            ? balance.open_position_data.unrealized_pnl_percent
                            : parseFloat(
                                String(
                                  balance.open_position_data
                                    .unrealized_pnl_percent || 0
                                )
                              )) > 0
                            ? "text-green-400"
                            : (typeof balance.open_position_data
                                .unrealized_pnl_percent === "number"
                                ? balance.open_position_data
                                    .unrealized_pnl_percent
                                : parseFloat(
                                    String(
                                      balance.open_position_data
                                        .unrealized_pnl_percent || 0
                                    )
                                  )) < 0
                            ? "text-red-400"
                            : "text-white"
                        }`}
                      >
                        {(typeof balance.open_position_data
                          .unrealized_pnl_percent === "number"
                          ? balance.open_position_data.unrealized_pnl_percent
                          : parseFloat(
                              String(
                                balance.open_position_data
                                  .unrealized_pnl_percent || 0
                              )
                            )) > 0
                          ? "+"
                          : ""}
                        {typeof balance.open_position_data
                          .unrealized_pnl_percent === "number"
                          ? balance.open_position_data.unrealized_pnl_percent.toFixed(
                              2
                            )
                          : parseFloat(
                              String(
                                balance.open_position_data
                                  .unrealized_pnl_percent || 0
                              )
                            ).toFixed(2)}
                        %
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-gray-700 p-4 rounded-lg text-gray-400 text-center">
            No se pudo cargar la información de balance. Intenta actualizar.
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">{bot.name}</h2>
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

        {/* Navegación por tabs */}
        <div className="px-6 pt-4">
          <div className="flex border-b border-gray-700">
            <button
              className={`py-2 px-4 text-sm font-medium ${
                activeTab === "info"
                  ? "text-blue-500 border-b-2 border-blue-500"
                  : "text-gray-400 hover:text-white"
              }`}
              onClick={() => setActiveTab("info")}
            >
              Información
            </button>
            <button
              className={`py-2 px-4 text-sm font-medium ${
                activeTab === "transactions"
                  ? "text-blue-500 border-b-2 border-blue-500"
                  : "text-gray-400 hover:text-white"
              }`}
              onClick={() => setActiveTab("transactions")}
            >
              Transacciones
            </button>
            <button
              className={`py-2 px-4 text-sm font-medium ${
                activeTab === "balance"
                  ? "text-blue-500 border-b-2 border-blue-500"
                  : "text-gray-400 hover:text-white"
              }`}
              onClick={() => setActiveTab("balance")}
            >
              Balance
            </button>
          </div>
        </div>

        {/* Contenido de la tab activa */}
        <div className="p-6 overflow-y-auto flex-grow">
          {renderTabContent()}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-700 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimpleBotDetailModal;
