import { BaseApiService } from "./BaseApiService";
import { AuthTokens } from "./auth";

export interface TradingBot {
  id: number;
  name: string;
  symbol: string;
  interval: string;
  strategy_type: string;
  active: boolean;
  auto_trade: boolean;
  capital_allocation: string | number; // Permitir tanto string como número
  available_capital: string | number; // Permitir tanto string como número
  max_trades_per_day?: number;
  profit_percentage: string | number; // Permitir tanto string como número
  total_trades_count: number;
  successful_trades_count: number;
  total_profit: string | number; // Permitir tanto string como número
  last_run_at?: string;
  created_at: string;
  updated_at: string;
  indicators?: Record<string, any>;
  trade_settings?: Record<string, any>;
  market_conditions?: Record<string, any>;
}

export interface BotsListResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
  };
  data: TradingBot[];
}

export interface BotListFilters {
  active?: boolean;
  symbol?: string;
  strategy_type?: string;
}

// Interfaz para crear un nuevo bot
export interface BotCreationData {
  name: string;
  symbol: string;
  interval: string;
  strategy_type: string;
  capital_allocation: number;
  max_trades_per_day?: number;
  auto_trade: boolean;
  indicators: { // Ahora es requerido (no opcional)
    rsi: {
      enabled: boolean;
      buy_threshold: number;
      sell_threshold: number;
      period: number;
      weight: number;
    };
    stochastic: {
      enabled: boolean;
      k_period: number;
      d_period: number;
      slowing: number;
      buy_threshold: number;
      sell_threshold: number;
      weight: number;
    };
    ema: {
      enabled: boolean;
      short_period: number;
      medium_period: number;
      long_period: number;
      very_long_period: number;
      weight: number;
    };
    macd: {
      enabled: boolean;
      fast_period: number;
      slow_period: number;
      signal_period: number;
      weight: number;
    };
    bollinger: {
      enabled: boolean;
      period: number;
      standard_deviation: number;
      weight: number;
    };
    atr: {
      enabled: boolean;
      period: number;
      multiplier: number;
      weight: number;
    };
    obv: {
      enabled: boolean;
      threshold: number;
      weight: number;
    };
    [key: string]: any; // Para permitir otros indicadores
  };
  trade_settings: { // Ahora es requerido (no opcional)
    position_sizing_method: string;
    max_position_size: number;
    take_profit_percentage: number;
    stop_loss_percentage: number;
    trailing_stop_enabled: boolean;
    trailing_stop_percentage: number;
    risk_reward_ratio_threshold: number;
    risk_per_trade: number;
    [key: string]: any; // Para permitir otras configuraciones
  };
  market_conditions: { // Ahora es requerido (no opcional)
    trade_in_uptrend: boolean;
    trade_in_downtrend: boolean;
    trade_in_sideways: boolean;
    min_volatility: number;
    max_volatility: number;
    min_volume: number;
    [key: string]: any; // Para permitir otras condiciones
  };
}

class BotService extends BaseApiService {
  /**
   * Obtiene la lista de bots de trading del usuario
   */
  async getBots(
    page: number = 1,
    perPage: number = 10,
    filters?: BotListFilters
  ): Promise<BotsListResponse> {
    // Construir query params
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('per_page', perPage.toString());
    
    if (filters) {
      if (filters.active !== undefined) {
        queryParams.append('active', filters.active.toString());
      }
      if (filters.symbol) {
        queryParams.append('symbol', filters.symbol);
      }
      if (filters.strategy_type) {
        queryParams.append('strategy_type', filters.strategy_type);
      }
    }
    
    return this.request<BotsListResponse>(
      `/api/v1/trading_bots?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }
  
  /**
   * Activa un bot de trading
   */
  async activateBot(id: number): Promise<{ message: string; bot: Partial<TradingBot> }> {
    return this.request<{ message: string; bot: Partial<TradingBot> }>(
      `/api/v1/trading_bots/${id}/activate`,
      { method: 'POST' }
    );
  }
  
  /**
   * Desactiva un bot de trading
   */
  async deactivateBot(id: number): Promise<{ message: string; bot: Partial<TradingBot> }> {
    return this.request<{ message: string; bot: Partial<TradingBot> }>(
      `/api/v1/trading_bots/${id}/deactivate`,
      { method: 'POST' }
    );
  }
  
  /**
   * Elimina un bot de trading
   */
  async deleteBot(id: number): Promise<void> {
    return this.request<void>(
      `/api/v1/trading_bots/${id}`,
      { method: 'DELETE' }
    );
  }

  /**
   * Crea un nuevo bot de trading
   */
  async createBot(botData: BotCreationData): Promise<TradingBot> {
    return this.request<TradingBot>(
      '/api/v1/trading_bots',
      { 
        method: 'POST',
        body: { trading_bot: botData } 
      }
    );
  }

  /**
   * Actualiza un bot de trading existente
   */
  async updateBot(id: number, botData: Partial<BotCreationData>): Promise<TradingBot> {
    return this.request<TradingBot>(
      `/api/v1/trading_bots/${id}`,
      { 
        method: 'PUT',
        body: { trading_bot: botData } 
      }
    );
  }
  
  /**
   * Obtiene un bot específico por su ID
   */
  async getBot(id: number): Promise<TradingBot> {
    return this.request<TradingBot>(
      `/api/v1/trading_bots/${id}`,
      { method: 'GET' }
    );
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const botService = new BotService();

// Funciones auxiliares para compatibilidad
export const getBots = (
  page: number = 1, 
  perPage: number = 10,
  filters?: BotListFilters
): Promise<BotsListResponse> => {
  return botService.getBots(page, perPage, filters);
};

export const activateBot = (id: number): Promise<{ message: string; bot: Partial<TradingBot> }> => {
  return botService.activateBot(id);
};

export const deactivateBot = (id: number): Promise<{ message: string; bot: Partial<TradingBot> }> => {
  return botService.deactivateBot(id);
};

export const deleteBot = (id: number): Promise<void> => {
  return botService.deleteBot(id);
};

export const createBot = (botData: BotCreationData): Promise<TradingBot> => {
  return botService.createBot(botData);
};

// Funciones auxiliares adicionales para compatibilidad
export const updateBot = (id: number, botData: Partial<BotCreationData>): Promise<TradingBot> => {
  return botService.updateBot(id, botData);
};

export const getBot = (id: number): Promise<TradingBot> => {
  return botService.getBot(id);
};
