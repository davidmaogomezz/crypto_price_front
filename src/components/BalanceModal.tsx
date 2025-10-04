"use client";

import React, { useState, useEffect } from "react";
import { getCookie } from "@/utils/cookies";
import { AuthTokens } from "@/services/auth";
import {
  Balance,
  BalanceSummary,
  getBalances,
  getBalanceSummary,
} from "@/services/balanceService";

interface BalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BalanceModal: React.FC<BalanceModalProps> = ({ isOpen, onClose }) => {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [summary, setSummary] = useState<BalanceSummary | null>(null);
  const [metadata, setMetadata] = useState<{
    count: number;
    page: number;
    pages: number;
    total_value: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("value");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [minValue, setMinValue] = useState<string>("");
  const [showOnlyMajors, setShowOnlyMajors] = useState<boolean>(false);
  const [view, setView] = useState<"list" | "summary">("list");
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const getAuthTokens = (): AuthTokens | null => {
    try {
      const storedTokens = getCookie("credentials");
      return storedTokens ? (JSON.parse(storedTokens) as AuthTokens) : null;
    } catch (e) {
      console.error("Error obteniendo tokens:", e);
      return null;
    }
  };

  const loadBalances = async (page: number = 1, filterOptions = {}) => {
    setIsLoading(true);
    setError(null);

    try {
      const tokens = getAuthTokens();
      if (!tokens) {
        setError("No se encontraron credenciales de autenticación");
        setIsLoading(false);
        return;
      }

      const response = await getBalances(tokens, page, 20, {
        sortBy,
        sortDirection,
        search: search || undefined,
        minValue: minValue ? parseFloat(minValue) : undefined,
        type: showOnlyMajors ? "major" : undefined,
        ...filterOptions,
      });

      if (page === 1) {
        setBalances(response.data);
      } else {
        // Añadir a los balances existentes si estamos paginando
        setBalances((prev) => [...prev, ...response.data]);
      }

      setMetadata({
        count: response.metadata.count,
        page: response.metadata.page,
        pages: response.metadata.pages,
        total_value: response.metadata.total_value,
      });

      setCurrentPage(page);

      // Cargar el resumen si estamos en la primera página
      if (page === 1) {
        loadSummary();
      }
    } catch (err) {
      console.error("Error cargando balances:", err);
      setError(
        err instanceof Error ? err.message : "Error desconocido al cargar datos"
      );
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const loadSummary = async () => {
    try {
      const tokens = getAuthTokens();
      if (!tokens) {
        return;
      }

      const summaryData = await getBalanceSummary(tokens);
      setSummary(summaryData);
    } catch (err) {
      console.error("Error cargando resumen:", err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadBalances(1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleApplyFilters = () => {
    loadBalances(1);
  };

  const handleClearFilters = () => {
    setSearch("");
    setSortBy("value");
    setSortDirection("desc");
    setMinValue("");
    setShowOnlyMajors(false);
    loadBalances(1, {
      search: undefined,
      sortBy: "value",
      sortDirection: "desc",
      minValue: undefined,
      type: undefined,
    });
  };

  const handleLoadMore = () => {
    if (metadata && currentPage < metadata.pages && !isLoadingMore) {
      setIsLoadingMore(true);
      loadBalances(currentPage + 1);
    }
  };

  const formatNumber = (value: string | number, decimals = 2) => {
    if (value === undefined || value === null) return "N/A";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num)
      ? "N/A"
      : num.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
  };

  // Manejo para no mostrar el modal si no está abierto
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">Balances</h2>
          <div className="flex space-x-4 items-center">
            <div className="flex space-x-2">
              <button
                className={`px-3 py-1 text-sm rounded ${
                  view === "list" ? "bg-blue-600" : "bg-gray-700"
                }`}
                onClick={() => setView("list")}
              >
                Lista
              </button>
              <button
                className={`px-3 py-1 text-sm rounded ${
                  view === "summary" ? "bg-blue-600" : "bg-gray-700"
                }`}
                onClick={() => setView("summary")}
              >
                Resumen
              </button>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                ></path>
              </svg>
            </button>
          </div>
        </div>

        {/* Cuerpo del modal */}
        <div className="flex-grow overflow-auto p-6">
          {isLoading && balances.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-gray-400">Cargando balances...</p>
            </div>
          ) : error ? (
            <div className="text-red-400 py-4 text-center">
              <p>{error}</p>
              <button
                onClick={() => loadBalances(1)}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Reintentar
              </button>
            </div>
          ) : view === "list" ? (
            <>
              {/* Filtros */}
              <div className="mb-6 bg-gray-700/50 p-4 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Buscar
                    </label>
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar activo..."
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Ordenar por
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    >
                      <option value="value">Valor USD</option>
                      <option value="asset">Nombre</option>
                      <option value="free">Disponible</option>
                      <option value="total">Total</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Dirección
                    </label>
                    <select
                      value={sortDirection}
                      onChange={(e) =>
                        setSortDirection(e.target.value as "asc" | "desc")
                      }
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    >
                      <option value="desc">Mayor a menor</option>
                      <option value="asc">Menor a mayor</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">
                      Valor mínimo USD
                    </label>
                    <input
                      type="number"
                      value={minValue}
                      onChange={(e) => setMinValue(e.target.value)}
                      placeholder="Valor mínimo..."
                      min="0"
                      step="0.01"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={showOnlyMajors}
                        onChange={(e) => setShowOnlyMajors(e.target.checked)}
                        className="form-checkbox rounded text-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-500"
                      />
                      <span className="text-white">Solo principales</span>
                    </label>
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={handleClearFilters}
                    className="px-4 py-2 border border-gray-600 text-gray-300 rounded hover:bg-gray-700"
                  >
                    Limpiar filtros
                  </button>
                  <button
                    onClick={handleApplyFilters}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Aplicar filtros
                  </button>
                </div>
              </div>

              {/* Tabla de balances */}
              {metadata && (
                <div className="flex justify-between items-center mb-4">
                  <p className="text-gray-400 text-sm">
                    Mostrando {balances.length} de {metadata.count} activos
                  </p>
                  <p className="text-white font-semibold">
                    Valor total: ${formatNumber(metadata.total_value)}
                  </p>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="min-w-full bg-gray-800">
                  <thead>
                    <tr className="text-left text-gray-400 border-b border-gray-700">
                      <th className="px-4 py-3">Activo</th>
                      <th className="px-4 py-3 text-right">Disponible</th>
                      <th className="px-4 py-3 text-right">Bloqueado</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Precio USD</th>
                      <th className="px-4 py-3 text-right">Valor USD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((balance) => (
                      <tr
                        key={balance.asset}
                        className="border-b border-gray-700/50 hover:bg-gray-700/30"
                      >
                        <td className="px-4 py-3 font-medium">
                          {balance.asset}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {formatNumber(balance.free)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {formatNumber(balance.locked)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatNumber(balance.total)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          ${formatNumber(balance.price_usd)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          ${formatNumber(balance.usd_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {metadata && metadata.page < metadata.pages && (
                <div className="mt-6 text-center">
                  {isLoadingMore ? (
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500 mr-2"></div>
                      <span className="text-gray-400">
                        Cargando más balances...
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={handleLoadMore}
                      className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                    >
                      Cargar más balances
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            // Vista de resumen
            <>
              {summary ? (
                <div className="space-y-6">
                  {/* Resumen general */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-700 p-4 rounded-lg text-center">
                      <p className="text-gray-400 text-sm">
                        Valor total en USD
                      </p>
                      <p className="text-2xl font-bold">
                        ${formatNumber(summary.total_value)}
                      </p>
                    </div>
                    <div className="bg-gray-700 p-4 rounded-lg text-center">
                      <p className="text-gray-400 text-sm">Total de activos</p>
                      <p className="text-2xl font-bold">
                        {summary.asset_count}
                      </p>
                    </div>
                    <div className="bg-gray-700 p-4 rounded-lg text-center">
                      <p className="text-gray-400 text-sm">Actualizado</p>
                      <p className="text-lg font-medium">
                        {new Date(summary.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Top Assets */}
                  <div className="bg-gray-700/50 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold mb-4">
                      Principales activos
                    </h3>
                    <div className="space-y-3">
                      {summary.top_assets.map((asset) => (
                        <div
                          key={asset.asset}
                          className="bg-gray-700 p-3 rounded-lg"
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="text-lg font-medium">
                                {asset.asset}
                              </span>
                              <p className="text-gray-400 text-sm">
                                ${formatNumber(asset.value)} ({asset.percentage}
                                %)
                              </p>
                            </div>
                            <div className="h-2 w-32 bg-gray-600 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500"
                                style={{
                                  width: `${Math.min(
                                    parseFloat(asset.percentage),
                                    100
                                  )}%`,
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Distribución */}
                  <div className="bg-gray-700/50 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold mb-4">
                      Distribución por tipo
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-gray-700 p-3 rounded-lg text-center">
                        <p className="text-gray-400 text-sm">Stablecoins</p>
                        <p className="text-lg font-medium">
                          {summary.distribution.stablecoins}%
                        </p>
                      </div>
                      <div className="bg-gray-700 p-3 rounded-lg text-center">
                        <p className="text-gray-400 text-sm">
                          Principales criptomonedas
                        </p>
                        <p className="text-lg font-medium">
                          {summary.distribution.major_cryptos}%
                        </p>
                      </div>
                      <div className="bg-gray-700 p-3 rounded-lg text-center">
                        <p className="text-gray-400 text-sm">Otros</p>
                        <p className="text-lg font-medium">
                          {summary.distribution.other}%
                        </p>
                      </div>
                    </div>

                    {/* Gráfico de pastel */}
                    <div className="mt-5 flex justify-center">
                      <div className="w-48 h-48 rounded-full bg-gray-800 relative">
                        <div
                          className="absolute inset-0 rounded-full border-8 border-blue-500"
                          style={{
                            clipPath: `polygon(50% 50%, -50% 0%, ${
                              100 - parseFloat(summary.distribution.stablecoins)
                            }% 0%)`,
                          }}
                        ></div>
                        <div
                          className="absolute inset-0 rounded-full border-8 border-green-500"
                          style={{
                            clipPath: `polygon(50% 50%, ${
                              100 - parseFloat(summary.distribution.stablecoins)
                            }% 0%, 
                              ${
                                100 -
                                parseFloat(summary.distribution.stablecoins) -
                                parseFloat(summary.distribution.major_cryptos)
                              }% 100%)`,
                          }}
                        ></div>
                        <div
                          className="absolute inset-0 rounded-full border-8 border-yellow-500"
                          style={{
                            clipPath: `polygon(50% 50%, ${
                              100 -
                              parseFloat(summary.distribution.stablecoins) -
                              parseFloat(summary.distribution.major_cryptos)
                            }% 100%, 100% 100%)`,
                          }}
                        ></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <p className="text-xs text-gray-400">Total</p>
                            <p className="font-bold">
                              ${formatNumber(summary.total_value, 0)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center mt-4 space-x-6">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                        <span className="text-sm">Stablecoins</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                        <span className="text-sm">Principales</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                        <span className="text-sm">Otros</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-4"></div>
                  <p className="text-gray-400">
                    Cargando resumen de balances...
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-700 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default BalanceModal;
