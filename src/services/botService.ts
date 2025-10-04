import { BaseApiService } from "./BaseApiService";

export interface TradingBot {
  id: number;
  name: string;
  symbol: string;
  interval: string;
  strategy_type: string;
  capital_allocation: number;
  available_capital: number;
  max_trades_per_day: number | null;
  active: boolean;
  auto_trade: boolean;
  indicators: {
    rsi?: {
      enabled: boolean;
      buy_threshold: number;
      sell_threshold: number;
      weight: number;
    };
    macd?: {
      enabled: boolean;
      weight: number;
    };
    bollinger?: {
      enabled: boolean;
      weight: number;
    };
    ema?: {
      enabled: boolean;
      weight: number;
    };
    stochastic?: {
      enabled: boolean;
      buy_threshold: number;
      sell_threshold: number;
      weight: number;
    };
    atr?: {
      enabled: boolean;
      weight: number;
    };
    obv?: {
      enabled: boolean;
      weight: number;
    };
  };
  trade_settings: {
    position_sizing_method: string;
    max_position_size: number;
    stop_loss_percentage: number;
    take_profit_percentage: number;
    risk_per_trade?: number;
  };
  market_conditions: {
    trade_in_uptrend: boolean;
    trade_in_downtrend: boolean;
    trade_in_sideways: boolean;
    min_volatility: number | null;
    max_volatility: number | null;
  };
  last_run_at: string | null;
  total_trades_count: number;
  successful_trades_count: number;
  total_profit: number;
  profit_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface TradingSignal {
  id: number;
  trading_bot_id: number;
  symbol: string;
  price: string | number;
  signal_type: 'buy' | 'sell';
  signal_strength: number;
  position_size: number;
  stop_loss: string | number;
  take_profit: string | number;
  executed: boolean;
  execution_price: string | number | null;
  executed_at: string | null;
  analysis_id: number;
  created_at: string;
  updated_at: string;
}

export interface ExecutedTrade {
  id: number;
  trading_bot_id: number;
  trading_signal_id: number;
  symbol: string;
  trade_type: 'buy' | 'sell';
  entry_price: string | number;
  exit_price: string | number | null;
  position_size: number;
  stop_loss: string | number;
  take_profit: string | number;
  profit_loss: number;
  status: 'open' | 'closed' | 'cancelled';
  close_reason: string | null;
  opened_at: string;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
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

export interface SignalListResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
  };
  data: TradingSignal[];
}

export interface TradeListResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
    total_profit_loss: string;
    win_rate: string;
  };
  data: ExecutedTrade[];
}

export interface BotPerformance {
  summary: {
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    win_rate: number;
    average_profit: number;
    average_loss: number;
    profit_factor: number;
    total_profit_loss: number;
    profit_percentage: number;
    max_drawdown: number;
    max_drawdown_percentage: number;
    sharpe_ratio: number;
  };
  monthly_performance: Array<{
    month: string;
    trades: number;
    win_rate: number;
    profit_loss: number;
    profit_percentage: number;
  }>;
  by_signal_type: Record<string, {
    trades: number;
    win_rate: number;
    profit_loss: number;
    profit_percentage: number;
  }>;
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any; // Para permitir otras configuraciones
  };
  market_conditions: { // Ahora es requerido (no opcional)
    trade_in_uptrend: boolean;
    trade_in_downtrend: boolean;
    trade_in_sideways: boolean;
    min_volatility: number;
    max_volatility: number;
    min_volume: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  /**
   * Obtiene las señales generadas por un bot
   */
  async getBotSignals(
    id: number,
    page: number = 1,
    perPage: number = 10,
    filters?: {
      executed?: boolean;
      signal_type?: string;
      date_from?: string;
      date_to?: string;
    }
  ): Promise<SignalListResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('per_page', perPage.toString());
    
    if (filters) {
      if (filters.executed !== undefined) {
        queryParams.append('executed', filters.executed.toString());
      }
      if (filters.signal_type) {
        queryParams.append('signal_type', filters.signal_type);
      }
      if (filters.date_from) {
        queryParams.append('date_from', filters.date_from);
      }
      if (filters.date_to) {
        queryParams.append('date_to', filters.date_to);
      }
    }
    
    return this.request<SignalListResponse>(
      `/api/v1/trading_bots/${id}/signals?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }

  /**
   * Obtiene las operaciones ejecutadas por un bot
   */
  async getBotTrades(
    id: number,
    page: number = 1,
    perPage: number = 10,
    filters?: {
      status?: string;
      trade_type?: string;
      profitable?: boolean;
      date_from?: string;
      date_to?: string;
    }
  ): Promise<TradeListResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('per_page', perPage.toString());
    
    if (filters) {
      if (filters.status) {
        queryParams.append('status', filters.status);
      }
      if (filters.trade_type) {
        queryParams.append('trade_type', filters.trade_type);
      }
      if (filters.profitable !== undefined) {
        queryParams.append('profitable', filters.profitable.toString());
      }
      if (filters.date_from) {
        queryParams.append('date_from', filters.date_from);
      }
      if (filters.date_to) {
        queryParams.append('date_to', filters.date_to);
      }
    }
    
    return this.request<TradeListResponse>(
      `/api/v1/trading_bots/${id}/trades?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }

  /**
   * Obtiene el rendimiento y estadísticas de un bot
   */
  async getBotPerformance(id: number, period: string = 'month'): Promise<BotPerformance> {
    return this.request<BotPerformance>(
      `/api/v1/trading_bots/${id}/performance?period=${period}`,
      { method: 'GET' }
    );
  }

  /**
   * Duplica un bot existente
   */
  async duplicateBot(
    id: number, 
    options?: { name?: string; symbol?: string }
  ): Promise<{ message: string; bot: Partial<TradingBot> }> {
    return this.request<{ message: string; bot: Partial<TradingBot> }>(
      `/api/v1/trading_bots/${id}/duplicate`,
      { 
        method: 'POST',
        body: options 
      }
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

export const getBotSignals = (
  id: number,
  page: number = 1,
  perPage: number = 10,
  filters?: {
    executed?: boolean;
    signal_type?: string;
    date_from?: string;
    date_to?: string;
  }
): Promise<SignalListResponse> => {
  return botService.getBotSignals(id, page, perPage, filters);
};

export const getBotTrades = (
  id: number,
  page: number = 1,
  perPage: number = 10,
  filters?: {
    status?: string;
    trade_type?: string;
    profitable?: boolean;
    date_from?: string;
    date_to?: string;
  }
): Promise<TradeListResponse> => {
  return botService.getBotTrades(id, page, perPage, filters);
};

export const getBotPerformance = (id: number, period: string = 'month'): Promise<BotPerformance> => {
  return botService.getBotPerformance(id, period);
};

export const duplicateBot = (
  id: number,
  options?: { name?: string; symbol?: string }
): Promise<{ message: string; bot: Partial<TradingBot> }> => {
  return botService.duplicateBot(id, options);
};
