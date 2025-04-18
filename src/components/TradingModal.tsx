"use client";

import React, { useState, useEffect } from "react";
import { getCookie } from "@/utils/cookies";
import { AuthTokens } from "@/services/auth";
import { Balance, getBalances } from "@/services/balanceService";
import {
  OrderSide,
  OrderType,
  TimeInForce,
  OrderRequest,
  OrderResponse,
  createOrder,
  orderService,
} from "@/services/orderService";

interface TradingModalProps {
  isOpen: boolean;
  onClose: () => void;
  symbol: string;
  currentPrice: number;
}

const TradingModal: React.FC<TradingModalProps> = ({
  isOpen,
  onClose,
  symbol,
  currentPrice,
}) => {
  // Datos de la orden
  const [side, setSide] = useState<OrderSide>("BUY");
  const [orderType, setOrderType] = useState<OrderType>("MARKET");
  const [quantity, setQuantity] = useState<string>("");
  const [quoteQuantity, setQuoteQuantity] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [timeInForce, setTimeInForce] = useState<TimeInForce>("GTC");

  // UI states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<OrderResponse | null>(null);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [balancesLoading, setBalancesLoading] = useState<boolean>(true);
  const [inputMode, setInputMode] = useState<"base" | "quote">("quote");

  // Trading pair info
  const [baseAsset, setBaseAsset] = useState<string>("");
  const [quoteAsset, setQuoteAsset] = useState<string>("");

  // Balance info
  const [baseBalance, setBaseBalance] = useState<number>(0);
  const [quoteBalance, setQuoteBalance] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      // Reset form
      setSide("BUY");
      setOrderType("MARKET");
      setQuantity("");
      setQuoteQuantity("");
      setPrice(currentPrice ? currentPrice.toString() : "");
      setTimeInForce("GTC");
      setError(null);
      setSuccess(null);

      // Parse trading pair
      const { base, quote } = orderService.parseTradingPair(symbol);
      setBaseAsset(base);
      setQuoteAsset(quote);

      // Load balances
      loadBalances();
    }
  }, [isOpen, symbol, currentPrice]);

  // Update price when currentPrice changes
  useEffect(() => {
    if (currentPrice) {
      setPrice(currentPrice.toString());
    }
  }, [currentPrice]);

  const getAuthTokens = (): AuthTokens | null => {
    try {
      const storedTokens = getCookie("credentials");
      return storedTokens ? (JSON.parse(storedTokens) as AuthTokens) : null;
    } catch (e) {
      console.error("Error obteniendo tokens:", e);
      return null;
    }
  };

  const loadBalances = async () => {
    setBalancesLoading(true);
    try {
      const tokens = getAuthTokens();
      if (!tokens) {
        setError("No se encontraron credenciales de autenticación");
        setBalancesLoading(false);
        return;
      }

      // Get trading pair components
      const { base, quote } = orderService.parseTradingPair(symbol);

      // Load only the needed balances (base and quote assets)
      const response = await getBalances(tokens, 1, 100, {
        assets: `${base},${quote}`,
      });

      setBalances(response.data);

      // Set available balances
      const baseAssetBalance = response.data.find((b) => b.asset === base);
      const quoteAssetBalance = response.data.find((b) => b.asset === quote);

      setBaseBalance(baseAssetBalance ? parseFloat(baseAssetBalance.free) : 0);
      setQuoteBalance(
        quoteAssetBalance ? parseFloat(quoteAssetBalance.free) : 0
      );
    } catch (err) {
      console.error("Error cargando balances:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error desconocido al cargar balances"
      );
    } finally {
      setBalancesLoading(false);
    }
  };

  const validateForm = (): boolean => {
    // Reset previous errors
    setError(null);

    // Basic validation
    if (!symbol) {
      setError("Debes seleccionar un par de trading");
      return false;
    }

    if (orderType === "MARKET") {
      // En órdenes de mercado, debe proporcionar quantity O quoteOrderQty
      if (inputMode === "base" && (!quantity || parseFloat(quantity) <= 0)) {
        setError("Debes ingresar una cantidad válida");
        return false;
      }

      if (
        inputMode === "quote" &&
        (!quoteQuantity || parseFloat(quoteQuantity) <= 0)
      ) {
        setError("Debes ingresar un monto válido");
        return false;
      }
    } else if (orderType === "LIMIT") {
      // En órdenes de límite, necesitamos quantity, price y timeInForce
      if (!quantity || parseFloat(quantity) <= 0) {
        setError("Debes ingresar una cantidad válida");
        return false;
      }

      if (!price || parseFloat(price) <= 0) {
        setError("Debes ingresar un precio válido");
        return false;
      }
    }

    // Validate balances
    if (side === "BUY") {
      // Al comprar, necesitamos tener suficiente de la moneda quote (ej: USDT)
      const requiredQuote =
        inputMode === "quote"
          ? parseFloat(quoteQuantity || "0")
          : parseFloat(quantity || "0") * parseFloat(price || "0");

      if (requiredQuote > quoteBalance) {
        setError(
          `Saldo insuficiente. Tienes ${quoteBalance.toFixed(
            8
          )} ${quoteAsset} disponible`
        );
        return false;
      }
    } else {
      // Al vender, necesitamos tener suficiente de la moneda base (ej: BTC)
      const requiredBase =
        inputMode === "base"
          ? parseFloat(quantity || "0")
          : parseFloat(quoteQuantity || "0") / parseFloat(price || "0");

      if (requiredBase > baseBalance) {
        setError(
          `Saldo insuficiente. Tienes ${baseBalance.toFixed(
            8
          )} ${baseAsset} disponible`
        );
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Construir objeto de orden
      const orderRequest: OrderRequest = {
        symbol,
        side,
        type: orderType,
      };

      // Agregar parámetros según el tipo de orden
      if (orderType === "MARKET") {
        if (inputMode === "base") {
          orderRequest.quantity = parseFloat(quantity);
        } else {
          orderRequest.quoteOrderQty = parseFloat(quoteQuantity);
        }
      } else {
        // LIMIT order
        orderRequest.quantity = parseFloat(quantity);
        orderRequest.price = parseFloat(price);
        orderRequest.timeInForce = timeInForce;
      }

      // Enviar orden
      const response = await createOrder(orderRequest);
      setSuccess(response);

      // Recargar balances
      loadBalances();
    } catch (err) {
      console.error("Error creando orden:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Error desconocido al crear la orden"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const setMax = () => {
    if (side === "BUY") {
      // Al comprar, el máximo es el saldo de la quote currency
      if (inputMode === "quote") {
        // Usar 99.5% del balance para dejar margen para las comisiones
        setQuoteQuantity((quoteBalance * 0.995).toFixed(2));
      } else {
        // Convertir el saldo máximo de quote a base usando el precio actual
        const maxBase = (quoteBalance * 0.995) / parseFloat(price || "1");
        setQuantity(maxBase.toFixed(8));
      }
    } else {
      // Al vender, el máximo es el saldo de la base currency
      if (inputMode === "base") {
        // Usar 100% del balance (las comisiones se cobran en la quote currency)
        setQuantity(baseBalance.toFixed(8));
      } else {
        // Convertir el saldo máximo de base a quote usando el precio actual
        const maxQuote = baseBalance * parseFloat(price || "1");
        setQuoteQuantity(maxQuote.toFixed(2));
      }
    }
  };

  const updateQuantities = (value: string, mode: "base" | "quote") => {
    const numValue = parseFloat(value || "0");

    if (mode === "base") {
      setQuantity(value);
      // Actualizar quoteQuantity si hay price
      if (price) {
        const quoteValue = numValue * parseFloat(price);
        setQuoteQuantity(quoteValue.toFixed(2));
      }
    } else {
      setQuoteQuantity(value);
      // Actualizar quantity si hay price
      if (price) {
        const baseValue = numValue / parseFloat(price);
        setQuantity(baseValue.toFixed(8));
      }
    }
  };

  // No mostrar el modal si no está abierto
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-md w-full flex flex-col">
        {/* Header del modal */}
        <div className="flex justify-between items-center border-b border-gray-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">
            {side === "BUY" ? "Comprar" : "Vender"} {baseAsset}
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

        {/* Cuerpo del modal */}
        <div className="flex-grow p-6">
          {success ? (
            <div className="bg-green-600/20 border border-green-500 text-green-300 p-4 rounded-lg mb-4">
              <h3 className="font-bold text-lg mb-2">¡Operación exitosa!</h3>
              <p>
                {success.side === "BUY" ? "Compra" : "Venta"} de{" "}
                {success.executed_quantity} {baseAsset} completada.
              </p>
              <p className="mt-1">
                Precio promedio: {parseFloat(success.average_price).toFixed(2)}{" "}
                {quoteAsset}
              </p>
              <p className="mt-1">
                Monto total: {success.quote_quantity} {quoteAsset}
              </p>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setSuccess(null)}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Nueva operación
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Error message */}
              {error && (
                <div className="bg-red-600/20 border border-red-500 text-red-300 p-3 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {/* Selector de operación */}
              <div className="mb-4">
                <div className="bg-gray-700 rounded-lg p-1 flex">
                  <button
                    type="button"
                    className={`flex-1 py-2 rounded-md ${
                      side === "BUY"
                        ? "bg-green-600 text-white"
                        : "text-gray-300"
                    }`}
                    onClick={() => setSide("BUY")}
                  >
                    Comprar
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2 rounded-md ${
                      side === "SELL"
                        ? "bg-red-600 text-white"
                        : "text-gray-300"
                    }`}
                    onClick={() => setSide("SELL")}
                  >
                    Vender
                  </button>
                </div>
              </div>

              {/* Tipo de orden */}
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-1">
                  Tipo de orden
                </label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as OrderType)}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                >
                  <option value="MARKET">Mercado (ejecución inmediata)</option>
                  <option value="LIMIT">Límite (precio específico)</option>
                </select>
              </div>

              {/* Saldo disponible */}
              <div className="mb-4 bg-gray-700/50 p-3 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">
                    Saldo {side === "BUY" ? quoteAsset : baseAsset}:
                  </span>
                  {balancesLoading ? (
                    <span className="text-gray-400">Cargando...</span>
                  ) : (
                    <span className="text-white">
                      {side === "BUY"
                        ? `${quoteBalance.toFixed(2)} ${quoteAsset}`
                        : `${baseBalance.toFixed(8)} ${baseAsset}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Precio actual */}
              <div className="mb-4">
                <div className="flex justify-between items-center text-sm mb-1">
                  <label className="text-gray-400">Precio {quoteAsset}</label>
                  <span className="text-gray-300">
                    {currentPrice.toFixed(2)} {quoteAsset}
                  </span>
                </div>

                {orderType === "LIMIT" && (
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      // Actualizar la cantidad conversion
                      if (inputMode === "base" && quantity) {
                        const quoteValue =
                          parseFloat(quantity) *
                          parseFloat(e.target.value || "0");
                        setQuoteQuantity(quoteValue.toFixed(2));
                      } else if (inputMode === "quote" && quoteQuantity) {
                        const baseValue =
                          parseFloat(quoteQuantity) /
                          parseFloat(e.target.value || "1");
                        setQuantity(baseValue.toFixed(8));
                      }
                    }}
                    step="any"
                    min="0"
                    placeholder={`Precio en ${quoteAsset}`}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                )}
              </div>

              {/* Selector de modo de entrada */}
              <div className="mb-4">
                <div className="bg-gray-700 rounded-lg p-1 flex text-sm">
                  <button
                    type="button"
                    className={`flex-1 py-1 rounded-md ${
                      inputMode === "base"
                        ? "bg-blue-600 text-white"
                        : "text-gray-300"
                    }`}
                    onClick={() => setInputMode("base")}
                  >
                    Cantidad ({baseAsset})
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-1 rounded-md ${
                      inputMode === "quote"
                        ? "bg-blue-600 text-white"
                        : "text-gray-300"
                    }`}
                    onClick={() => setInputMode("quote")}
                  >
                    Monto ({quoteAsset})
                  </button>
                </div>
              </div>

              {/* Cantidad de la operación */}
              {inputMode === "base" ? (
                <div className="mb-4">
                  <div className="flex justify-between items-center text-sm mb-1">
                    <label className="text-gray-400">
                      Cantidad {baseAsset}
                    </label>
                    <button
                      type="button"
                      onClick={setMax}
                      className="text-blue-500 text-xs hover:underline"
                    >
                      MAX
                    </button>
                  </div>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => updateQuantities(e.target.value, "base")}
                    step="0.00000001"
                    min="0"
                    placeholder={`Cantidad en ${baseAsset}`}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                  {price && quantity && (
                    <div className="mt-1 text-xs text-gray-400">
                      ≈ {(parseFloat(quantity) * parseFloat(price)).toFixed(2)}{" "}
                      {quoteAsset}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mb-4">
                  <div className="flex justify-between items-center text-sm mb-1">
                    <label className="text-gray-400">Monto {quoteAsset}</label>
                    <button
                      type="button"
                      onClick={setMax}
                      className="text-blue-500 text-xs hover:underline"
                    >
                      MAX
                    </button>
                  </div>
                  <input
                    type="number"
                    value={quoteQuantity}
                    onChange={(e) => updateQuantities(e.target.value, "quote")}
                    step="0.01"
                    min="0"
                    placeholder={`Monto en ${quoteAsset}`}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  />
                  {price && quoteQuantity && (
                    <div className="mt-1 text-xs text-gray-400">
                      ≈{" "}
                      {(parseFloat(quoteQuantity) / parseFloat(price)).toFixed(
                        8
                      )}{" "}
                      {baseAsset}
                    </div>
                  )}
                </div>
              )}

              {/* Parámetros adicionales para órdenes LIMIT */}
              {orderType === "LIMIT" && (
                <div className="mb-4">
                  <label className="block text-sm text-gray-400 mb-1">
                    Duración de la orden
                  </label>
                  <select
                    value={timeInForce}
                    onChange={(e) =>
                      setTimeInForce(e.target.value as TimeInForce)
                    }
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                  >
                    <option value="GTC">
                      GTC - Good Till Cancel (Hasta cancelar)
                    </option>
                    <option value="IOC">
                      IOC - Immediate or Cancel (Inmediata o cancelar)
                    </option>
                    <option value="FOK">
                      FOK - Fill or Kill (Ejecutar todo o nada)
                    </option>
                  </select>
                </div>
              )}

              {/* Botón de envío */}
              <button
                type="submit"
                className={`w-full py-3 mt-4 rounded-lg text-white font-medium ${
                  side === "BUY"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                    Procesando...
                  </div>
                ) : (
                  `${side === "BUY" ? "Comprar" : "Vender"} ${baseAsset}`
                )}
              </button>
            </form>
          )}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-700 px-6 py-3 flex justify-between">
          <div className="text-xs text-gray-500">
            Las operaciones se ejecutan en Binance
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TradingModal;
