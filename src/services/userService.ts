import { BaseApiService } from "./BaseApiService";

export interface UserProfile {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  mode_testnet: boolean;
  binance_api_key?: string;
  binance_api_secret?: string;
  binance_test_api_key?: string;
  binance_test_api_secret?: string;
  // Campos calculados
  has_production_credentials?: boolean;
  has_testnet_credentials?: boolean;
  can_switch_to_production?: boolean;
}

export interface UpdateUserProfileParams {
  username?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  mode_testnet?: boolean;
  binance_api_key?: string;
  binance_api_secret?: string;
  binance_test_api_key?: string;
  binance_test_api_secret?: string;
}

export interface BinanceCredentialsValidation {
  valid: boolean;
  error?: string;
  message?: string;
}

interface UserProfileResponse {
  user: UserProfile;
}

class UserService extends BaseApiService {
  /**
   * Obtiene el perfil del usuario actual
   */
  async getProfile(): Promise<UserProfile> {
    const response = await this.request<UserProfileResponse>('/api/v1/user');
    return response.user;
  }

  /**
   * Actualiza el perfil del usuario actual
   */
  async updateProfile(data: UpdateUserProfileParams): Promise<UserProfile> {
    const response = await this.request<UserProfileResponse>('/api/v1/user', {
      method: 'PUT',
      body: { user: data }
    });
    return response.user;
  }

  /**
   * Actualiza específicamente el modo testnet
   */
  async toggleTestnetMode(enableTestnet: boolean): Promise<UserProfile> {
    return this.updateProfile({ mode_testnet: enableTestnet });
  }

  /**
   * Valida credenciales de Binance
   */
  async validateBinanceCredentials(
    apiKey: string, 
    apiSecret: string, 
    isTestnet: boolean
  ): Promise<BinanceCredentialsValidation> {
    const response = await this.request<BinanceCredentialsValidation>(
      '/api/v1/user/validate_binance_credentials',
      {
        method: 'POST',
        body: {
          api_key: apiKey,
          api_secret: apiSecret,
          is_testnet: isTestnet
        }
      }
    );
    return response;
  }
}

// Exportar una instancia única del servicio para uso en la aplicación
export const userService = new UserService();

// Mantener funciones simples para compatibilidad con el código existente
export const getProfile = async (): Promise<UserProfile> => {
  return userService.getProfile();
};

export const updateProfile = async (data: UpdateUserProfileParams): Promise<UserProfile> => {
  return userService.updateProfile(data);
};

export const toggleTestnetMode = async (enableTestnet: boolean): Promise<UserProfile> => {
  return userService.toggleTestnetMode(enableTestnet);
};

export const validateBinanceCredentials = async (
  apiKey: string, 
  apiSecret: string, 
  isTestnet: boolean
): Promise<BinanceCredentialsValidation> => {
  return userService.validateBinanceCredentials(apiKey, apiSecret, isTestnet);
};
