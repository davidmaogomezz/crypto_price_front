import { BaseApiService } from "./BaseApiService";

export interface SimpleBot {
  id: number;
  name: string;
  symbol: string;
  capital_amount: string | number;
  capital_percentage: string | number;
  active: boolean;
  rsi_signal: boolean;
  stochastic_signal: boolean;
  ema_signal: boolean;
  macd_signal: boolean;
  bollinger_signal: boolean;
  open_position: boolean;
  current_position_id: number | null;
  total_trades: number;
  winning_trades: number;
  total_profit: string | number;
  // Nuevos campos para stop loss y trailing stop
  stop_loss_enabled: boolean;
  stop_loss_percentage: string | number;
  trailing_stop_enabled: boolean;
  trailing_stop_percentage: string | number;
  trailing_stop_activation_percentage: string | number;
  // Campo para indicar en qué modo fue creado
  created_in_testnet: boolean;
  creation_mode?: string; // Campo calculado del backend
  created_at: string;
  updated_at: string;
}

export interface SimpleBotTransaction {
  id: number;
  simple_bot_id: number;
  transaction_type: 'buy' | 'sell';
  price: string | number;
  amount: string | number;
  value: string | number;
  order_id: string;
  technical_analysis_id: number | null;
  related_transaction_id: number | null;
  profit: string | number | null;
  status: 'pending' | 'completed' | 'failed';
  error_message: string | null;
  sell_reason: 'signal' | 'stop_loss' | 'trailing_stop' | null;
  stop_loss_price: string | number | null;
  trailing_stop_price: string | number | null;
  created_at: string;
  updated_at: string;
}

export interface SimpleBotsListResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
    current_mode: string; // Nuevo: modo actual del usuario
  };
  data: SimpleBot[];
}

export interface SimpleBotTransactionsResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
  };
  data: SimpleBotTransaction[];
}

export interface SimpleBotBalance {
  capital_amount: number | string;
  available_capital: number | string;
  capital_percentage: number | string;
  current_capital: number | string;
  total_profit: number | string;
  roi_percentage: number | string;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: string;
  open_position: boolean;
  open_position_data?: {
    entry_price: number | string;
    entry_value: number | string;
    amount: number | string;
    current_price: number | string;
    current_value: number | string;
    unrealized_pnl: number | string;
    unrealized_pnl_percent: number | string;
  };
}

export interface SimpleBotListFilters {
  active?: boolean;
  symbol?: string;
}

export interface SimpleBotCreationData {
  name: string;
  symbol: string;
  capital_amount: number;
  capital_percentage: number;
  rsi_signal: boolean;
  stochastic_signal: boolean;
  ema_signal: boolean;
  macd_signal: boolean;
  bollinger_signal: boolean;
  // Nuevos campos para stop loss y trailing stop
  stop_loss_enabled: boolean;
  stop_loss_percentage: number;
  trailing_stop_enabled: boolean;
  trailing_stop_percentage: number;
  trailing_stop_activation_percentage: number;
}

class SimpleBotService extends BaseApiService {
  /**
   * Obtiene la lista de bots simples del usuario
   */
  async getBots(
    page: number = 1,
    perPage: number = 10,
    filters?: SimpleBotListFilters
  ): Promise<SimpleBotsListResponse> {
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
    }
    
    return this.request<SimpleBotsListResponse>(
      `/api/v1/simple_bots?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }
  
  /**
   * Obtiene un bot simple específico por su ID
   */
  async getBot(id: number): Promise<SimpleBot> {
    return this.request<SimpleBot>(
      `/api/v1/simple_bots/${id}`,
      { method: 'GET' }
    );
  }

  /**
   * Crea un nuevo bot simple
   */
  async createBot(botData: SimpleBotCreationData): Promise<SimpleBot> {
    return this.request<SimpleBot>(
      '/api/v1/simple_bots',
      { 
        method: 'POST',
        body: { simple_bot: botData } 
      }
    );
  }

  /**
   * Actualiza un bot simple existente
   */
  async updateBot(id: number, botData: Partial<SimpleBotCreationData>): Promise<SimpleBot> {
    return this.request<SimpleBot>(
      `/api/v1/simple_bots/${id}`,
      { 
        method: 'PUT',
        body: { simple_bot: botData } 
      }
    );
  }
  
  /**
   * Elimina un bot simple
   */
  async deleteBot(id: number): Promise<void> {
    return this.request<void>(
      `/api/v1/simple_bots/${id}`,
      { method: 'DELETE' }
    );
  }
  
  /**
   * Activa un bot simple
   */
  async activateBot(id: number): Promise<{ message: string; bot: Partial<SimpleBot> }> {
    return this.request<{ message: string; bot: Partial<SimpleBot> }>(
      `/api/v1/simple_bots/${id}/activate`,
      { method: 'POST' }
    );
  }
  
  /**
   * Desactiva un bot simple
   */
  async deactivateBot(id: number): Promise<{ message: string; bot: Partial<SimpleBot> }> {
    return this.request<{ message: string; bot: Partial<SimpleBot> }>(
      `/api/v1/simple_bots/${id}/deactivate`,
      { method: 'POST' }
    );
  }

  /**
   * Obtiene las transacciones de un bot específico
   */
  async getBotTransactions(
    id: number,
    page: number = 1,
    perPage: number = 10,
    filters?: {
      status?: string;
      transaction_type?: string;
      date_from?: string;
      date_to?: string;
    }
  ): Promise<SimpleBotTransactionsResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('per_page', perPage.toString());
    
    if (filters) {
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.transaction_type) queryParams.append('transaction_type', filters.transaction_type);
      if (filters.date_from) queryParams.append('date_from', filters.date_from);
      if (filters.date_to) queryParams.append('date_to', filters.date_to);
    }
    
    return this.request<SimpleBotTransactionsResponse>(
      `/api/v1/simple_bots/${id}/transactions?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }

  /**
   * Obtiene el balance y estadísticas de un bot específico
   */
  async getBotBalance(id: number): Promise<SimpleBotBalance> {
    return this.request<SimpleBotBalance>(
      `/api/v1/simple_bots/${id}/balance`,
      { method: 'GET' }
    );
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const simpleBotService = new SimpleBotService();

// Funciones auxiliares para compatibilidad
export const getSimpleBots = (
  page: number = 1, 
  perPage: number = 10,
  filters?: SimpleBotListFilters
): Promise<SimpleBotsListResponse> => {
  return simpleBotService.getBots(page, perPage, filters);
};

export const getSimpleBot = (id: number): Promise<SimpleBot> => {
  return simpleBotService.getBot(id);
};

export const createSimpleBot = (botData: SimpleBotCreationData): Promise<SimpleBot> => {
  return simpleBotService.createBot(botData);
};

export const updateSimpleBot = (id: number, botData: Partial<SimpleBotCreationData>): Promise<SimpleBot> => {
  return simpleBotService.updateBot(id, botData);
};

export const deleteSimpleBot = (id: number): Promise<void> => {
  return simpleBotService.deleteBot(id);
};

export const activateSimpleBot = (id: number): Promise<{ message: string; bot: Partial<SimpleBot> }> => {
  return simpleBotService.activateBot(id);
};

export const deactivateSimpleBot = (id: number): Promise<{ message: string; bot: Partial<SimpleBot> }> => {
  return simpleBotService.deactivateBot(id);
};

export const getSimpleBotTransactions = (
  id: number,
  page: number = 1,
  perPage: number = 10,
  filters?: {
    status?: string;
    transaction_type?: string;
    date_from?: string;
    date_to?: string;
  }
): Promise<SimpleBotTransactionsResponse> => {
  return simpleBotService.getBotTransactions(id, page, perPage, filters);
};

export const getSimpleBotBalance = (id: number): Promise<SimpleBotBalance> => {
  return simpleBotService.getBotBalance(id);
};
