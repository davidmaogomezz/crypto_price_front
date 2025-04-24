"use client";

import React, { useState, useEffect } from "react";
import { 
  getBots, 
  TradingBot, 
  BotsListResponse, 
  BotListFilters,
  activateBot,
  deactivateBot,
  deleteBot
} from "@/services/botService";
import BotFormModal from "./BotFormModal"; // Reemplazar las importaciones previas
import { getCookie } from "@/utils/cookies";
import { AuthTokens } from "@/services/auth";

interface BotListModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BotListModal: React.FC<BotListModalProps> = ({ isOpen, onClose }) => {
  // Estados para la lista de bots
  const [bots, setBots] = useState<TradingBot[]>([]);
  const [metadata, setMetadata] = useState<BotsListResponse["metadata"]>({
    count: 0,
    page: 1,
    items: 0,
    pages: 0,
    prev: null,
    next: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados para filtros y paginación
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [filters, setFilters] = useState<BotListFilters>({});
  
  // Estados para acciones en los bots
  const [actionInProgress, setActionInProgress] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  // Estados para los modales unificados
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [botToEdit, setBotToEdit] = useState<number | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');

  // Cargar bots cuando el modal se abre o cambian los parámetros de búsqueda
  useEffect(() => {
    if (isOpen) {
      loadBots();
    }
  }, [isOpen, page, perPage, filters]);

  const loadBots = async () => {
    if (!isOpen) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await getBots(page, perPage, filters);
      setBots(response.data);
      setMetadata(response.metadata);
    } catch (err) {
      console.error("Error al cargar los bots:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error desconocido al cargar los bots"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilters: Partial<BotListFilters>) => {
    // Resetear la página a 1 cuando cambian los filtros
    setPage(1);
    setFilters((prevFilters) => ({
      ...prevFilters,
      ...newFilters,
    }));
  };

  const handleActivateBot = async (botId: number) => {
    setActionInProgress(botId);
    setError(null);
    
    try {
      await activateBot(botId);
      // Actualizar el estado del bot en la lista local
      setBots(bots.map(bot => 
        bot.id === botId ? { ...bot, active: true } : bot
      ));
    } catch (err) {
      console.error("Error al activar el bot:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error al activar el bot"
      );
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDeactivateBot = async (botId: number) => {
    setActionInProgress(botId);
    setError(null);
    
    try {
      await deactivateBot(botId);
      // Actualizar el estado del bot en la lista local
      setBots(bots.map(bot => 
        bot.id === botId ? { ...bot, active: false } : bot
      ));
    } catch (err) {
      console.error("Error al desactivar el bot:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error al desactivar el bot"
      );
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDeleteBot = async (botId: number) => {
    setActionInProgress(botId);
    setError(null);
    
    try {
      await deleteBot(botId);
      // Eliminar el bot de la lista local
      setBots(bots.filter(bot => bot.id !== botId));
      setConfirmDelete(null);
    } catch (err) {
      console.error("Error al eliminar el bot:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error al eliminar el bot"
      );
    } finally {
      setActionInProgress(null);
    }
  };

  // Función auxiliar para asegurarse de que los valores son tratados como números
  const toNumber = (value: string | number | undefined): number => {
    if (value === undefined || value === null) return 0;
    if (typeof value === 'number') return value;
    return parseFloat(value) || 0; // Convertir a número o devolver 0 si no es válido
  };

  // Función para manejar la creación de un nuevo bot
  const handleCreateBot = () => {
    setFormMode('create');
    setBotToEdit(null);
    setIsFormModalOpen(true);
  };

  // Función para manejar la edición de un bot
  const handleEditBot = (botId: number) => {
    setFormMode('edit');
    setBotToEdit(botId);
    setIsFormModalOpen(true);
  };

  // Función para manejar el éxito de la operación de creación o edición
  const handleFormSuccess = () => {
    // Recargar la lista de bots
    loadBots();
  };

  // Renderizar el indicador de estado (activo/inactivo)
  const renderStatus = (bot: TradingBot) => {
    if (bot.active) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
          Activo
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
          Inactivo
        </span>
      );
    }
  };

  // No mostrar el modal si no está abierto
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full flex flex-col max-h-[90vh]">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">
            Mis Bots de Trading
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 111.414 1.414L11.414 10l4.293 4.293a1 1 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 01-1.414-1.414L8.586 10 4.293 5.707a1 1 010-1.414z"
                clipRule="evenodd"
              ></path>
            </svg>
          </button>
        </div>

        {/* Cuerpo del modal */}
        <div className="flex-grow p-6 overflow-y-auto">
          {/* Filtros */}
          <div className="mb-6 bg-gray-700 rounded-lg p-4 flex flex-wrap gap-4 items-end">
            {/* Filtro por estado */}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Estado</label>
              <select
                value={filters.active === undefined ? '' : filters.active ? 'true' : 'false'}
                onChange={(e) => {
                  const value = e.target.value;
                  handleFilterChange({
                    active: value === '' ? undefined : value === 'true'
                  });
                }}
                className="bg-gray-800 border border-gray-600 rounded-md px-3 py-2 text-sm text-white w-36"
              >
                <option value="">Todos</option>
                <option value="true">Activos</option>
                <option value="false">Inactivos</option>
              </select>
            </div>

            {/* Filtro por símbolo */}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Par de trading</label>
              <input
                type="text"
                placeholder="Ej: BTCUSDT"
                value={filters.symbol || ''}
                onChange={(e) => handleFilterChange({ symbol: e.target.value || undefined })}
                className="bg-gray-800 border border-gray-600 rounded-md px-3 py-2 text-sm text-white w-36"
              />
            </div>

            {/* Filtro por tipo de estrategia */}
            <div>
              <label className="block text-sm text-gray-400 mb-1">Estrategia</label>
              <select
                value={filters.strategy_type || ''}
                onChange={(e) => handleFilterChange({ 
                  strategy_type: e.target.value || undefined 
                })}
                className="bg-gray-800 border border-gray-600 rounded-md px-3 py-2 text-sm text-white w-48"
              >
                <option value="">Todas</option>
                <option value="momentum_based">Momentum</option>
                <option value="trend_following">Tendencia</option>
                <option value="mean_reversion">Reversión a la media</option>
                <option value="breakout">Ruptura</option>
              </select>
            </div>

            {/* Botón para limpiar filtros */}
            <div className="ml-auto">
              <button
                onClick={() => {
                  setFilters({});
                  setPage(1);
                }}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-md text-sm"
              >
                Limpiar filtros
              </button>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {/* Loading state */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-400">Cargando bots...</span>
            </div>
          ) : bots.length === 0 ? (
            <div className="text-center py-20 text-gray-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-16 w-16 mx-auto mb-4 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 01.707.293l5.414 5.414a1 1 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="text-xl mb-2">No se encontraron bots</p>
              <p className="mb-4">
                No tienes bots de trading configurados o no hay bots que coincidan con los filtros aplicados.
              </p>
              <button
                onClick={handleCreateBot}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
              >
                Crear nuevo bot
              </button>
            </div>
          ) : (
            /* Tabla de bots */
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-700">
                <thead className="bg-gray-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Nombre
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Par
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Estrategia
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Capital
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Rentabilidad
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-gray-800 divide-y divide-gray-700">
                  {bots.map((bot) => (
                    <tr key={bot.id} className="hover:bg-gray-700/50">
                      <td className="px-4 py-3 text-sm text-white">
                        {bot.name}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="font-mono">{bot.symbol}</span>
                        <span className="text-xs text-gray-400 ml-2">{bot.interval}</span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {bot.strategy_type === 'momentum_based' && 'Momentum'}
                        {bot.strategy_type === 'trend_following' && 'Tendencia'}
                        {bot.strategy_type === 'mean_reversion' && 'Reversión media'}
                        {bot.strategy_type === 'breakout' && 'Ruptura'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div>{toNumber(bot.capital_allocation).toFixed(2)}</div>
                        <div className="text-xs text-gray-400">
                          Disponible: {toNumber(bot.available_capital).toFixed(2)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span 
                          className={toNumber(bot.profit_percentage) >= 0 ? 'text-green-400' : 'text-red-400'}
                        >
                          {toNumber(bot.profit_percentage) >= 0 ? '+' : ''}
                          {toNumber(bot.profit_percentage).toFixed(2)}%
                        </span>
                        <div className="text-xs text-gray-400">
                          {bot.successful_trades_count}/{bot.total_trades_count} operaciones
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {renderStatus(bot)}
                        {bot.auto_trade && (
                          <span className="inline-flex items-center ml-1 px-1.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                            Auto
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center space-x-2">
                          {/* Botón de edición */}
                          <button
                            onClick={() => handleEditBot(bot.id)}
                            className="text-blue-400 hover:text-blue-300"
                            title="Editar bot"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>

                          {/* Botón de activación/desactivación */}
                          {bot.active ? (
                            <button
                              onClick={() => handleDeactivateBot(bot.id)}
                              className="text-yellow-400 hover:text-yellow-300"
                              title="Desactivar bot"
                              disabled={actionInProgress === bot.id}
                            >
                              {actionInProgress === bot.id ? (
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              )}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivateBot(bot.id)}
                              className="text-green-400 hover:text-green-300"
                              title="Activar bot"
                              disabled={actionInProgress === bot.id}
                            >
                              {actionInProgress === bot.id ? (
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              )}
                            </button>
                          )}

                          {/* Botón de eliminación */}
                          <button
                            onClick={() => {
                              if (confirmDelete === bot.id) {
                                handleDeleteBot(bot.id);
                              } else {
                                setConfirmDelete(bot.id);
                              }
                            }}
                            className="text-red-400 hover:text-red-300"
                            title={confirmDelete === bot.id ? "Confirmar eliminación" : "Eliminar bot"}
                            disabled={actionInProgress === bot.id}
                          >
                            {actionInProgress === bot.id ? (
                              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : confirmDelete === bot.id ? (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            )}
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
          {!loading && bots.length > 0 && (
            <div className="mt-4 flex justify-between items-center">
              <div className="text-sm text-gray-400">
                Mostrando {metadata.items} de {metadata.count} bots
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setPage(metadata.prev || 1)}
                  disabled={!metadata.prev}
                  className={`px-3 py-1 rounded ${
                    metadata.prev
                      ? "bg-gray-700 hover:bg-gray-600 text-white"
                      : "bg-gray-800 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  &larr; Anterior
                </button>
                
                <div className="flex items-center space-x-1">
                  {Array.from({ length: metadata.pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`px-3 py-1 rounded ${
                        p === metadata.page
                          ? "bg-blue-600 text-white"
                          : "bg-gray-700 hover:bg-gray-600 text-white"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                
                <button
                  onClick={() => setPage(metadata.next || metadata.page)}
                  disabled={!metadata.next}
                  className={`px-3 py-1 rounded ${
                    metadata.next
                      ? "bg-gray-700 hover:bg-gray-600 text-white"
                      : "bg-gray-800 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  Siguiente &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-700 px-6 py-4 flex justify-between">
          <button
            onClick={handleCreateBot}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md flex items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Crear nuevo bot
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-md"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Modal unificado para creación y edición */}
      <BotFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSuccess={handleFormSuccess}
        botId={botToEdit}
        mode={formMode}
      />
    </div>
  );
};

export default BotListModal;
