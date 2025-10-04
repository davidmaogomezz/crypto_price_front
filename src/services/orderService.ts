import { BaseApiService } from "./BaseApiService";

export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";
export type TimeInForce = "GTC" | "IOC" | "FOK";

export interface OrderRequest {
  symbol: string;
  side: OrderSide;
  type?: OrderType;
  quantity?: number;
  quoteOrderQty?: number;
  price?: number;
  timeInForce?: TimeInForce;
  newClientOrderId?: string;
}

export interface OrderFill {
  price: string;
  quantity: string;
  commission: string;
  commission_asset: string;
}

export interface OrderResponse {
  status: string;
  order_id: number;
  client_order_id: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  executed_quantity: string;
  quote_quantity: string;
  average_price: string;
  transaction_time: string;
  fills: OrderFill[];
}

class OrderService extends BaseApiService {
  /**
   * Crea una nueva orden de trading (compra o venta)
   */
  async createOrder(orderData: OrderRequest): Promise<OrderResponse> {
    return this.request<OrderResponse>(
      '/api/v1/orders',
      {
        method: 'POST',
        body: {
          order: orderData
        }
      }
    );
  }

  /**
   * Valida si el usuario tiene suficiente saldo para realizar una operación
   * @param asset El activo a validar (ej: BTC, USDT)
   * @param amount La cantidad necesaria
   * @param balances Los balances del usuario
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  validateBalance(asset: string, amount: number, balances: any[]): {
    isValid: boolean;
    availableAmount: number;
    error?: string;
  } {
    const balance = balances.find(b => b.asset === asset);

    if (!balance) {
      return {
        isValid: false,
        availableAmount: 0,
        error: `No tienes saldo de ${asset}`
      };
    }

    const availableAmount = parseFloat(balance.free);

    if (availableAmount < amount) {
      return {
        isValid: false,
        availableAmount,
        error: `Saldo insuficiente. Tienes ${availableAmount} ${asset} disponible`
      };
    }

    return {
      isValid: true,
      availableAmount
    };
  }

  /**
   * Convierte un par de trading en sus componentes (ej: BTCUSDT -> {base: BTC, quote: USDT})
   */
  parseTradingPair(pair: string): { base: string; quote: string } {
    // Símbolos comunes de quote currencies
    const commonQuotes = ['USDT', 'BUSD', 'BTC', 'ETH', 'BNB'];

    for (const quote of commonQuotes) {
      if (pair.endsWith(quote)) {
        return {
          base: pair.substring(0, pair.length - quote.length),
          quote
        };
      }
    }

    // Fallback: asumir que los últimos 4 caracteres son la quote currency
    return {
      base: pair.substring(0, pair.length - 4),
      quote: pair.substring(pair.length - 4)
    };
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const orderService = new OrderService();

// Función para compatibilidad con el código existente
export const createOrder = async (orderData: OrderRequest): Promise<OrderResponse> => {
  return orderService.createOrder(orderData);
};
