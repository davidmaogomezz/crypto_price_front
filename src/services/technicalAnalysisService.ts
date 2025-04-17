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

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005';

export const getTechnicalAnalysis = async (symbol: string, tokens: AuthTokens | null): Promise<TechnicalAnalysis> => {
  if (!tokens) {
    throw new Error('No hay credenciales de autenticación');
  }
  console.log('Tokens:', tokens);
  try {
    const response = await fetch(`${API_URL}/api/v1/technical_analyses?symbol=${symbol}&interval=1m`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': tokens["access-token"],
        'client': tokens.client,
        'uid': tokens.uid
      }
    });

    if (!response.ok) {
      throw new Error(`Error de API: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error obteniendo análisis técnico:', error);
    throw error;
  }
};

export const getTechnicalAnalysisHistory = async (
  symbol: string, 
  tokens: AuthTokens | null, 
  page: number = 1, 
  perPage: number = 15
): Promise<TechnicalAnalysisResponse> => {
  if (!tokens) {
    throw new Error('No hay credenciales de autenticación');
  }
  
  try {
    const response = await fetch(
      `${API_URL}/api/v1/technical_analyses?symbol=${symbol}&interval=1m&page=${page}&per_page=${perPage}`, 
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'access-token': tokens["access-token"],
          'client': tokens.client,
          'uid': tokens.uid
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Error de API: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error obteniendo historial de análisis técnico:', error);
    throw error;
  }
};
