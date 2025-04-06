/**
 * Funciones de utilidad para manejar cookies en el cliente
 */

export const setCookie = (name: string, value: string, days: number = 30) => {
  if (typeof window === 'undefined') return;
  
  try {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
    console.log(`Cookie ${name} establecida correctamente`);
  } catch (error) {
    console.error(`Error al establecer cookie ${name}:`, error);
  }
};

export const getCookie = (name: string): string | null => {
  if (typeof window === 'undefined') return null;
  
  try {
    const nameEQ = `${name}=`;
    const ca = document.cookie.split(';');
    
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    
    return null;
  } catch (error) {
    console.error(`Error al obtener cookie ${name}:`, error);
    return null;
  }
};

export const removeCookie = (name: string) => {
  if (typeof window === 'undefined') return;
  
  try {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    console.log(`Cookie ${name} eliminada correctamente`);
  } catch (error) {
    console.error(`Error al eliminar cookie ${name}:`, error);
  }
};
