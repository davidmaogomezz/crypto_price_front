import React, { useState, useEffect } from "react";
import { UserProfile, updateProfile, validateBinanceCredentials } from "@/services/userService";

interface BinanceConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  onUpdate: (updatedProfile: UserProfile) => void;
}

const BinanceConfigModal: React.FC<BinanceConfigModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onUpdate,
}) => {
  const [formData, setFormData] = useState({
    binance_api_key: "",
    binance_api_secret: "",
    binance_test_api_key: "",
    binance_test_api_secret: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isValidatingProd, setIsValidatingProd] = useState(false);
  const [validationResults, setValidationResults] = useState<{
    prod: { valid?: boolean; message?: string };
    test: { valid?: boolean; message?: string };
  }>({ prod: {}, test: {} });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && userProfile) {
      setFormData({
        binance_api_key: userProfile.binance_api_key || "",
        binance_api_secret: userProfile.binance_api_secret || "",
        binance_test_api_key: userProfile.binance_test_api_key || "",
        binance_test_api_secret: userProfile.binance_test_api_secret || "",
      });
      setValidationResults({ prod: {}, test: {} });
      setError(null);
    }
  }, [isOpen, userProfile]);

  const handleInputChange = (field: keyof typeof formData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData({ ...formData, [field]: e.target.value });
    // Limpiar validaciones cuando cambian los campos
    if (field.includes('test')) {
      setValidationResults(prev => ({ ...prev, test: {} }));
    } else {
      setValidationResults(prev => ({ ...prev, prod: {} }));
    }
  };

  const validateCredentials = async (type: 'prod' | 'test') => {
    const isTestnet = type === 'test';
    const apiKey = isTestnet ? formData.binance_test_api_key : formData.binance_api_key;
    const apiSecret = isTestnet ? formData.binance_test_api_secret : formData.binance_api_secret;

    if (!apiKey || !apiSecret) {
      setValidationResults(prev => ({
        ...prev,
        [type]: { valid: false, message: "API Key y Secret son requeridos" }
      }));
      return;
    }

    // Para testnet, solo verificar que los campos no estén vacíos
    if (isTestnet) {
      setValidationResults(prev => ({
        ...prev,
        test: { 
          valid: true, 
          message: "Credenciales de testnet configuradas (no requieren validación en vivo)" 
        }
      }));
      return;
    }

    // Para producción, hacer validación real
    try {
      setIsValidatingProd(true);
      const result = await validateBinanceCredentials(apiKey, apiSecret, false);
      setValidationResults(prev => ({
        ...prev,
        prod: { valid: result.valid, message: result.message || result.error }
      }));
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      setValidationResults(prev => ({
        ...prev,
        prod: { valid: false, message: "Error de conexión al validar credenciales" }
      }));
    } finally {
      setIsValidatingProd(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const updatedProfile = await updateProfile(formData);
      onUpdate(updatedProfile);
      onClose();
    } catch (error) {
      console.error("Error al guardar configuración:", error);
      setError(error instanceof Error ? error.message : "Error al guardar la configuración");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">Configuración de API Binance</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-600/20 border border-red-600/50 rounded text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Credenciales de Producción */}
            <div className="bg-gray-700 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Credenciales de Producción</h3>
                <button
                  onClick={() => validateCredentials('prod')}
                  disabled={isValidatingProd || !formData.binance_api_key || !formData.binance_api_secret}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isValidatingProd ? "Validando..." : "Validar"}
                </button>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={formData.binance_api_key}
                    onChange={handleInputChange("binance_api_key")}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ingresa tu API Key de producción"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API Secret
                  </label>
                  <input
                    type="password"
                    value={formData.binance_api_secret}
                    onChange={handleInputChange("binance_api_secret")}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ingresa tu API Secret de producción"
                  />
                </div>
              </div>

              {validationResults.prod.message && (
                <div className={`mt-3 p-2 rounded text-sm ${
                  validationResults.prod.valid 
                    ? 'bg-green-600/20 border border-green-600/50 text-green-400'
                    : 'bg-red-600/20 border border-red-600/50 text-red-400'
                }`}>
                  {validationResults.prod.message}
                </div>
              )}
            </div>

            {/* Credenciales de Testnet */}
            <div className="bg-gray-700 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Credenciales de Testnet</h3>
                <button
                  onClick={() => validateCredentials('test')}
                  disabled={!formData.binance_test_api_key || !formData.binance_test_api_secret}
                  className="px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Verificar
                </button>
              </div>
              
              <div className="mb-3 p-2 bg-purple-600/20 border border-purple-600/50 rounded text-purple-400 text-sm">
                <strong>Nota:</strong> Las credenciales de testnet no requieren validación en vivo. 
                Puedes obtener credenciales de prueba en{" "}
                <a 
                  href="https://testnet.binance.vision/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="underline hover:text-purple-300"
                >
                  testnet.binance.vision
                </a>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Test API Key
                  </label>
                  <input
                    type="text"
                    value={formData.binance_test_api_key}
                    onChange={handleInputChange("binance_test_api_key")}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Ingresa tu API Key de testnet"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Test API Secret
                  </label>
                  <input
                    type="password"
                    value={formData.binance_test_api_secret}
                    onChange={handleInputChange("binance_test_api_secret")}
                    className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Ingresa tu API Secret de testnet"
                  />
                </div>
              </div>

              {validationResults.test.message && (
                <div className={`mt-3 p-2 rounded text-sm ${
                  validationResults.test.valid 
                    ? 'bg-green-600/20 border border-green-600/50 text-green-400'
                    : 'bg-red-600/20 border border-red-600/50 text-red-400'
                }`}>
                  {validationResults.test.message}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BinanceConfigModal;
