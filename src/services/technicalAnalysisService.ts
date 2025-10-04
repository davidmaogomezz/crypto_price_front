import { BaseApiService } from "./BaseApiService";
import { AuthTokens } from "./auth";

export interface TechnicalIndicators {
  rsi: {
    value: number;
    signal: string;
    interpretation: string;
  };
  ema: {
    ema9: number;
    ema21: number;
    ema50: number;
    ema200: number;
    signal: string;
  };
  macd: {
    macd_line: number;
    signal_line: number;
    histogram: number;
    signal: string;
  };
  bollinger: {
    upper: number;
    middle: number;
    lower: number;
    bandwidth: number;
    percent_b: number;
    signal: string;
  };
  stochastic: {
    k: number;
    d: number;
    signal: string;
  };
}

export interface MarketCondition {
  trend: string;
  trend_strength: string;
  volatility: string;
  momentum: string;
}

export interface TradeSuggestion {
  position: string;
  conviction: string;
  entry_zone: string;
  stop_loss: number;
  targets: string[];
  risk_reward_ratio: string;
  time_frame: string;
}

export interface TechnicalAnalysis {
  id: number;
  symbol: string;
  interval: string;
  price: number;
  recommendation: string;
  confidence_score: number;
  generated_at: string;
  indicators: TechnicalIndicators;
  market_condition: MarketCondition;
  trade_suggestion?: TradeSuggestion;
}

export interface TechnicalAnalysisResponse {
  metadata: {
    count: number;
    page: number;
    items: number;
    pages: number;
    prev: number | null;
    next: number | null;
  };
  data: TechnicalAnalysis[];
}

export interface TechnicalAnalysisOptions {
  interval?: string;
  page?: number;
  per_page?: number;
  recommendation?: string;
  min_confidence?: number;
  date_from?: string;
  date_to?: string;
}

class TechnicalAnalysisService extends BaseApiService {
  /**
   * Obtiene el análisis técnico para un símbolo específico
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getTechnicalAnalysis(symbol: string, _tokens?: AuthTokens | null): Promise<TechnicalAnalysis> {

    const params = {
      symbol: symbol,
      interval: '1m'
    };

    return this.request<TechnicalAnalysis>(
      `/api/v1/technical_analyses${this.buildQueryString(params)}`
    );
  }

  /**
   * Obtiene el historial de análisis técnico con opciones de paginación y filtrado
   */
  async getTechnicalAnalysisHistory(
    symbol: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _tokens: AuthTokens | null = null,
    page: number = 1,
    perPage: number = 15,
    options: Partial<TechnicalAnalysisOptions> = {}
  ): Promise<TechnicalAnalysisResponse> {
    const params = {
      symbol,
      interval: options.interval || '1m',
      page,
      per_page: perPage,
      recommendation: options.recommendation,
      min_confidence: options.min_confidence,
      date_from: options.date_from,
      date_to: options.date_to
    };

    return this.request<TechnicalAnalysisResponse>(
      `/api/v1/technical_analyses${this.buildQueryString(params)}`
    );
  }

  /**
   * Obtiene oportunidades de trading basadas en análisis técnico
   */
  async getTradingOpportunities(
    minConfidence: number = 65,
    maxVolatility: number = 1.5,
    limit: number = 10
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<any[]> {
    const params = {
      min_confidence: minConfidence,
      max_volatility: maxVolatility,
      limit
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.request<any[]>(
      `/api/v1/technical_analyses/opportunities${this.buildQueryString(params)}`
    );
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const technicalAnalysisService = new TechnicalAnalysisService();

// Mantener las funciones anteriores para compatibilidad con el código existente
export const getTechnicalAnalysis = async (symbol: string, tokens: AuthTokens | null): Promise<TechnicalAnalysis> => {
  return technicalAnalysisService.getTechnicalAnalysis(symbol, tokens);
};

export const getTechnicalAnalysisHistory = async (
  symbol: string,
  tokens: AuthTokens | null,
  page: number = 1,
  perPage: number = 15
): Promise<TechnicalAnalysisResponse> => {
  return technicalAnalysisService.getTechnicalAnalysisHistory(symbol, tokens, page, perPage);
};
