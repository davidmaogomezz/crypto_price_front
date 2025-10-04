"use client";

import React, { useState, useEffect } from "react";
import { SimpleBot, getSimpleBots, activateSimpleBot, deactivateSimpleBot, deleteSimpleBot } from "@/services/simpleBotService";
import SimpleBotCreationModal from "./SimpleBotCreationModal";
import SimpleBotDetailModal from "./SimpleBotDetailModal";
import { useAlerts } from "@/contexts/AlertContext";

interface SimpleBotListModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SimpleBotListModal: React.FC<SimpleBotListModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { showSuccess, showError } = useAlerts();
  
  // Estado para la lista de bots
  const [bots, setBots] = useState<SimpleBot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filtros
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined);
  const [symbolFilter, setSymbolFilter] = useState<string>("");

  // Estado para modales de creación y detalle
  const [isCreationModalOpen, setIsCreationModalOpen] = useState(false);
  const [selectedBot, setSelectedBot] = useState<SimpleBot | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Cargar la lista de bots cuando se abre el modal o cambian los filtros
  useEffect(() => {
    if (isOpen) {
      loadBots();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentPage, activeFilter, symbolFilter]);

  // Función para cargar los bots
  const loadBots = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Preparar filtros
      const filters = {
        active: activeFilter,
        symbol: symbolFilter || undefined
      };
      
      // Llamar a la API
      const response = await getSimpleBots(currentPage, 10, filters);
      
      // Actualizar estados
      setBots(response.data);
      setTotalPages(response.metadata.pages);
      setTotalCount(response.metadata.count);
    } catch (err) {
      console.error("Error al cargar los bots:", err);
      setError("Hubo un problema al cargar la lista de bots");
    } finally {
      setIsLoading(false);
    }
  };

  // Función para activar un bot
  const handleActivate = async (bot: SimpleBot) => {
    try {
      await activateSimpleBot(bot.id);
      showSuccess(`Bot "${bot.name}" activado con éxito`);
      loadBots(); // Recargar la lista
    } catch (err) {
      console.error("Error al activar el bot:", err);
      showError("No se pudo activar el bot");
    }
  };

  // Función para desactivar un bot
  const handleDeactivate = async (bot: SimpleBot) => {
    try {
      await deactivateSimpleBot(bot.id);
      showSuccess(`Bot "${bot.name}" desactivado con éxito`);
      loadBots(); // Recargar la lista
    } catch (err) {
      console.error("Error al desactivar el bot:", err);
      showError("No se pudo desactivar el bot");
    }
  };

  // Función para eliminar un bot
  const handleDelete = async (bot: SimpleBot) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar el bot "${bot.name}"?`)) {
      try {
        await deleteSimpleBot(bot.id);
        showSuccess(`Bot "${bot.name}" eliminado con éxito`);
        loadBots(); // Recargar la lista
      } catch (err) {
        console.error("Error al eliminar el bot:", err);
        showError("No se pudo eliminar el bot");
      }
    }
  };

  // Función para ver detalles de un bot
  const handleViewDetails = (bot: SimpleBot) => {
    setSelectedBot(bot);
    setIsDetailModalOpen(true);
  };

  // Función para manejar la creación de un nuevo bot
  const handleBotCreated = () => {
    loadBots(); // Recargar la lista después de crear un bot
    setIsCreationModalOpen(false);
  };

  // Función para manejar actualización de bot desde el modal de detalle
  const handleBotUpdated = () => {
    loadBots(); // Recargar la lista después de actualizar un bot
    setIsDetailModalOpen(false);
    setSelectedBot(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full flex flex-col max-h-[90vh]">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">
            Bots de Trading Simples
            {/* Mostrar modo actual */}
            {bots.length > 0 && (
              <span className={`ml-2 px-2 py-1 rounded text-xs ${
                bots[0]?.created_in_testnet 
                  ? 'bg-purple-600/20 text-purple-400 border border-purple-600/50'
                  : 'bg-red-600/20 text-red-400 border border-red-600/50'
              }`}>
                Modo {bots[0]?.created_in_testnet ? 'Testnet' : 'Real'}
              </span>
            )}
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

        {/* Filtros y botón de creación */}
        <div className="px-6 pt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Estado</label>
              <select
                value={activeFilter === undefined ? "" : activeFilter.toString()}
                onChange={(e) => {
                  const value = e.target.value;
                  setActiveFilter(
                    value === "" ? undefined : value === "true"
                  );
                  setCurrentPage(1);
                }}
                className="bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white"
              >
                <option value="">Todos</option>
                <option value="true">Activos</option>
                <option value="false">Inactivos</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Símbolo</label>
              <input
                type="text"
                value={symbolFilter}
                onChange={(e) => {
                  setSymbolFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Ej: BTCUSDT"
                className="bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <button
            onClick={() => setIsCreationModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Crear Nuevo Bot Simple
          </button>
        </div>

        {/* Contenido del modal */}
        <div className="p-6 overflow-y-auto flex-grow">
          {isLoading ? (
            <div className="flex justify-center items-center h-60">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : error ? (
            <div className="bg-red-600/20 border border-red-500 text-red-300 p-4 rounded-lg">
              {error}
            </div>
          ) : bots.length === 0 ? (
            <div className="bg-gray-700/30 border border-gray-600 p-4 rounded-lg text-gray-400 text-center">
              No hay bots simples creados aún. Crea tu primer bot haciendo clic en Crear Nuevo Bot Simple.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-300">
                <thead className="text-xs uppercase bg-gray-700 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Nombre</th>
                    <th className="px-4 py-3">Símbolo</th>
                    <th className="px-4 py-3">Capital</th>
                    <th className="px-4 py-3">Señales</th>
                    <th className="px-4 py-3">Trades</th>
                    <th className="px-4 py-3">Ganancia</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 rounded-tr-lg">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {bots.map((bot) => (
                    <tr
                      key={bot.id}
                      className="border-t border-gray-700 hover:bg-gray-700/40"
                    >
                      <td className="px-4 py-3 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <span>{bot.name}</span>
                          {/* Indicador de modo de creación */}
                          <span className={`px-1.5 py-0.5 rounded text-xs ${
                            bot.created_in_testnet
                              ? 'bg-purple-900/50 text-purple-300'
                              : 'bg-red-900/50 text-red-300'
                          }`}>
                            {bot.created_in_testnet ? 'T' : 'R'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{bot.symbol}</td>
                      <td className="px-4 py-3">
                        {typeof bot.capital_amount === 'number'
                          ? bot.capital_amount.toFixed(2)
                          : parseFloat(bot.capital_amount).toFixed(2)} USDT
                        <div className="text-xs text-gray-500">
                          {bot.capital_percentage}% usado
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {bot.rsi_signal && (
                            <span className="px-1.5 py-0.5 bg-indigo-900/50 text-indigo-300 text-xs rounded">
                              RSI
                            </span>
                          )}
                          {bot.macd_signal && (
                            <span className="px-1.5 py-0.5 bg-purple-900/50 text-purple-300 text-xs rounded">
                              MACD
                            </span>
                          )}
                          {bot.ema_signal && (
                            <span className="px-1.5 py-0.5 bg-blue-900/50 text-blue-300 text-xs rounded">
                              EMA
                            </span>
                          )}
                          {bot.bollinger_signal && (
                            <span className="px-1.5 py-0.5 bg-teal-900/50 text-teal-300 text-xs rounded">
                              BOLL
                            </span>
                          )}
                          {bot.stochastic_signal && (
                            <span className="px-1.5 py-0.5 bg-green-900/50 text-green-300 text-xs rounded">
                              STOCH
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {bot.total_trades}
                        <div className="text-xs text-gray-500">
                          {bot.winning_trades} ganados
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            Number(bot.total_profit) > 0
                              ? "text-green-400"
                              : Number(bot.total_profit) < 0
                              ? "text-red-400"
                              : ""
                          }
                        >
                          {Number(bot.total_profit) > 0 && "+"}
                          {typeof bot.total_profit === 'number'
                            ? bot.total_profit.toFixed(2)
                            : parseFloat(String(bot.total_profit)).toFixed(2)} USDT
                          
                          <div className="text-xs text-gray-400">
                            {(() => {
                              // Asegurar que solo calculamos el porcentaje sobre el capital inicial,
                              // NO sobre el capital actual que incluye las ganancias
                              const profitValue = typeof bot.total_profit === 'number' 
                                ? bot.total_profit 
                                : parseFloat(String(bot.total_profit || 0));
                              
                              const capitalValue = typeof bot.capital_amount === 'number'
                                ? bot.capital_amount
                                : parseFloat(String(bot.capital_amount || 0));
                              
                              if (capitalValue === 0) return '0%';
                              
                              // Fórmula correcta y simplificada
                              const percentage = (profitValue / capitalValue) * 100;
                              return (percentage > 0 ? '+' : '') + percentage.toFixed(2) + '%';
                            })()}
                          </div>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            bot.active
                              ? "bg-green-900/30 text-green-400 border border-green-600"
                              : "bg-gray-700 text-gray-400 border border-gray-600"
                          }`}
                        >
                          {bot.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleViewDetails(bot)}
                            className="text-blue-400 hover:text-blue-300"
                            title="Ver detalles"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                          </button>
                          {bot.active ? (
                            <button
                              onClick={() => handleDeactivate(bot)}
                              className="text-yellow-400 hover:text-yellow-300"
                              title="Desactivar"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                                />
                              </svg>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(bot)}
                              className="text-green-400 hover:text-green-300"
                              title="Activar"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(bot)}
                            className="text-red-400 hover:text-red-300"
                            title="Eliminar"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginación */}
          {!isLoading && !error && bots.length > 0 && (
            <div className="flex justify-between items-center mt-6">
              <div className="text-sm text-gray-400">
                Mostrando {bots.length} de {totalCount} bots
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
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

      {/* Modal de creación */}
      {isCreationModalOpen && (
        <SimpleBotCreationModal
          isOpen={isCreationModalOpen}
          onClose={() => setIsCreationModalOpen(false)}
          onBotCreated={handleBotCreated}
        />
      )}

      {/* Modal de detalles */}
      {isDetailModalOpen && selectedBot && (
        <SimpleBotDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          bot={selectedBot}
          onBotUpdated={handleBotUpdated}
        />
      )}
    </div>
  );
};

export default SimpleBotListModal;
