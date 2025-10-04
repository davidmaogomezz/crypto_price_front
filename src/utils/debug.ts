/**
 * Utilidad para depuración en entornos de desarrollo
 */

// Solo registrar en entorno de desarrollo
const isDev = process.env.NODE_ENV === 'development';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const logDebug = (message: string, ...data: any[]) => {
  if (isDev) {
    console.log(`[DEBUG] ${message}`, ...data);
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const logError = (message: string, error: any) => {
  if (isDev) {
    console.error(`[ERROR] ${message}`, error);
  }
  // En producción podríamos enviar el error a un servicio de monitoreo
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const logInfo = (message: string, ...data: any[]) => {
  if (isDev) {
    console.info(`[INFO] ${message}`, ...data);
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const logWarning = (message: string, ...data: any[]) => {
  if (isDev) {
    console.warn(`[WARNING] ${message}`, ...data);
  }
};
