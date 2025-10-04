import { BaseApiService } from "./BaseApiService";
import { AuthTokens } from "./auth";

export interface BalanceMetadata {
  count: number;
  page: number;
  items: number;
  pages: number;
  prev: number | null;
  next: number | null;
  total_value: string;
  timestamp: string;
}

export interface Balance {
  asset: string;
  free: string;
  locked: string;
  total: string;
  price_usd: string;
  usd_value: string;
}

export interface BalancesResponse {
  metadata: BalanceMetadata;
  data: Balance[];
}

export interface BalanceSummary {
  total_value: string;
  asset_count: number;
  timestamp: string;
  top_assets: {
    asset: string;
    value: string;
    percentage: string;
  }[];
  distribution: {
    stablecoins: string;
    major_cryptos: string;
    other: string;
  };
}

export interface BalanceOptions {
  minValue?: number;
  maxValue?: number;
  assets?: string;
  type?: 'stablecoins' | 'major' | 'other';
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

class BalanceService extends BaseApiService {
  /**
   * Obtiene lista de balances con opciones de paginación y filtros
   */
  async getBalances(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _tokens: AuthTokens | null = null,
    page: number = 1,
    perPage: number = 20,
    options?: BalanceOptions
  ): Promise<BalancesResponse> {
    const params = {
      page,
      per_page: perPage,
      min_value: options?.minValue,
      max_value: options?.maxValue,
      assets: options?.assets,
      type: options?.type,
      search: options?.search,
      sort_by: options?.sortBy,
      sort_direction: options?.sortDirection
    };

    return this.request<BalancesResponse>(
      `/api/v1/balances${this.buildQueryString(params)}`
    );
  }

  /**
   * Obtiene el resumen de balances
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getBalanceSummary(_tokens: AuthTokens | null = null): Promise<BalanceSummary> {
    return this.request<BalanceSummary>('/api/v1/balances/summary');
  }

  /**
   * Obtiene información detallada de un activo específico
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getBalanceForAsset(asset: string, _tokens: AuthTokens | null = null): Promise<Balance> {
    return this.request<Balance>(`/api/v1/balances/${asset}`);
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const balanceService = new BalanceService();

// Mantener las funciones anteriores para compatibilidad con el código existente
export const getBalances = async (
  tokens: AuthTokens | null,
  page: number = 1,
  perPage: number = 20,
  options?: BalanceOptions
): Promise<BalancesResponse> => {
  return balanceService.getBalances(tokens, page, perPage, options);
};

export const getBalanceSummary = async (tokens: AuthTokens | null): Promise<BalanceSummary> => {
  return balanceService.getBalanceSummary(tokens);
};

export const getBalanceForAsset = async (asset: string, tokens: AuthTokens | null): Promise<Balance> => {
  return balanceService.getBalanceForAsset(asset, tokens);
};
