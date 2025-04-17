'use client';

import React, { useEffect, useState } from 'react';
import { getCookie } from '@/utils/cookies';
import { AuthTokens } from '@/services/auth';
import { 
  TechnicalAnalysis, 
  TechnicalAnalysisResponse,
  getTechnicalAnalysisHistory 
} from '@/services/technicalAnalysisService';

interface MarketAnalysisProps {
  symbol: string;
}

const MarketAnalysis: React.FC<MarketAnalysisProps> = ({ symbol }) => {
  const [analysisHistory, setAnalysisHistory] = useState<TechnicalAnalysis[]>([]);
  const [metadata, setMetadata] = useState<{
    count: number;
    page: number;
    pages: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [selectedAnalysisIndex, setSelectedAnalysisIndex] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [timelinePosition, setTimelinePosition] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [timeRange, setTimeRange] = useState<'1h' | '4h' | '12h' | '24h' | '7d'>('4h');
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const getAuthTokens = (): AuthTokens | null => {
    try {
      const storedTokens = getCookie('credentials');
      return storedTokens ? JSON.parse(storedTokens) as AuthTokens : null;
    } catch (e) {
      console.error('Error obteniendo tokens:', e);
      return null;
    }
  };

  const loadAnalysisHistory = async (page: number = 1) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const tokens = getAuthTokens();
      if (!tokens) {
        setError('No se encontraron credenciales de autenticación');
        setIsLoading(false);
        return;
      }
      
      const response = await getTechnicalAnalysisHistory(symbol, tokens, page, 15);
      setAnalysisHistory(response.data);
      setMetadata({
        count: response.metadata.count,
        page: response.metadata.page,
        pages: response.metadata.pages
      });
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error cargando historial de análisis:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido al cargar datos');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysisHistory();
    
    const intervalId = setInterval(() => {
      loadAnalysisHistory();
    }, 60000);
    
    return () => clearInterval(intervalId);
  }, [symbol]);

  const safeNumberFormat = (value: number | undefined | null): string => {
    if (value === undefined || value === null || isNaN(Number(value))) {
      return 'N/A';
    }
    return Number(value).toLocaleString();
  };

  const safeToFixed = (value: any, decimals: number = 2): string => {
    if (value === undefined || value === null) {
      return 'N/A';
    }
    
    const num = Number(value);
    if (isNaN(num)) {
      return 'N/A';
    }
    
    return num.toFixed(decimals);
  };

  const formatRecommendation = (rec: string): string => {
    switch (rec) {
      case 'strong_buy': return 'Comprar Fuerte';
      case 'buy': return 'Comprar';
      case 'neutral': return 'Mantener';
      case 'sell': return 'Vender';
      case 'strong_sell': return 'Vender Fuerte';
      default: return rec;
    }
  };

  const getRecommendationColor = (rec: string) => {
    if (rec.includes('buy') || rec.includes('strong_buy')) return 'text-green-500';
    if (rec.includes('sell') || rec.includes('strong_sell')) return 'text-red-500';
    return 'text-yellow-500';
  };

  const formatDateTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    
    const diasSemana = ['dom', 'lun', 'mart', 'miér', 'juev', 'vier', 'sáb'];
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    
    const diaSemana = diasSemana[date.getDay()];
    const dia = date.getDate();
    const mes = meses[date.getMonth()];
    const hora = date.getHours().toString().padStart(2, '0');
    const minutos = date.getMinutes().toString().padStart(2, '0');
    
    return `${diaSemana} ${dia} ${mes} ${hora}:${minutos}`;
  };

  const loadMoreAnalysis = async () => {
    if (metadata && metadata.page < metadata.pages && !isLoadingMore) {
      try {
        setIsLoadingMore(true);
        const tokens = getAuthTokens();
        if (!tokens) {
          setError('No se encontraron credenciales de autenticación');
          setIsLoadingMore(false);
          return;
        }
        
        const nextPage = metadata.page + 1;
        const response = await getTechnicalAnalysisHistory(symbol, tokens, nextPage, 15);
        
        // Añadir los nuevos datos al final del array existente
        setAnalysisHistory(prevHistory => [...prevHistory, ...response.data]);
        setMetadata({
          count: response.metadata.count,
          page: response.metadata.page,
          pages: response.metadata.pages
        });
      } catch (err) {
        console.error('Error cargando más análisis:', err);
        setError(err instanceof Error ? err.message : 'Error al cargar más datos');
      } finally {
        setIsLoadingMore(false);
      }
    }
  };

  const handleMouseEnter = (index: number) => {
    setSelectedAnalysisIndex(index);
  };

  const handleMouseLeave = () => {
    setSelectedAnalysisIndex(0);
  };

  // Modificar la función de navegación para asegurar consistencia: izquierda=pasado, derecha=presente
  const navigateTimeline = (direction: 'back' | 'forward') => {
    if (analysisHistory.length > 0) {
      if (direction === 'back') { // Hacia el pasado (más antiguo)
        // Avanzar hacia índices mayores en el array significa ir al pasado
        const nextPosition = Math.min(timelinePosition + 1, analysisHistory.length - 1);
        setTimelinePosition(nextPosition);
        
        // Cargar más datos históricos si nos acercamos al final del array
        if (nextPosition >= analysisHistory.length - 5 && metadata && metadata.page < metadata.pages) {
          loadAnalysisHistory(metadata.page + 1);
        }
      } else { // Hacia el futuro (más reciente)
        // Retroceder hacia índices menores en el array significa ir al presente/futuro
        setTimelinePosition(Math.max(timelinePosition - 1, 0));
      }
    }
  };

  const goToSpecificTime = (dateTime: Date) => {
    setSelectedDate(dateTime);
    
    const targetTimestamp = dateTime.getTime();
    
    if (analysisHistory.length > 0) {
      let closestIndex = 0;
      let smallestDiff = Infinity;
      
      analysisHistory.forEach((analysis, index) => {
        const analysisDate = new Date(analysis.generated_at);
        const diff = Math.abs(analysisDate.getTime() - targetTimestamp);
        
        if (diff < smallestDiff) {
          smallestDiff = diff;
          closestIndex = index;
        }
      });
      
      setTimelinePosition(closestIndex);
      setSelectedAnalysisIndex(closestIndex);
    } else {
      loadHistoricalDataForDate(dateTime);
    }
  };

  const loadHistoricalDataForDate = async (date: Date) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const tokens = getAuthTokens();
      if (!tokens) {
        setError('No se encontraron credenciales de autenticación');
        setIsLoading(false);
        return;
      }
      
      const formattedDate = date.toISOString().split('T')[0];
      
      const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'}/api/v1/technical_analyses?symbol=${symbol}&interval=1m&date_from=${formattedDate}&date_to=${formattedDate}`;
      
      const response = await fetch(url, {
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
      
      const result: TechnicalAnalysisResponse = await response.json();
      
      if (result.data.length > 0) {
        setAnalysisHistory(result.data);
        setMetadata({
          count: result.metadata.count,
          page: result.metadata.page,
          pages: result.metadata.pages
        });
        setTimelinePosition(0);
        setSelectedAnalysisIndex(0);
        setLastUpdate(new Date());
      } else {
        setError(`No se encontraron datos para ${formattedDate}`);
      }
    } catch (err) {
      console.error('Error cargando historial para fecha específica:', err);
      setError(err instanceof Error ? err.message : 'Error al cargar datos históricos');
    } finally {
      setIsLoading(false);
    }
  };

  const getTimelineRange = () => {
    if (analysisHistory.length === 0) return { start: null, end: null, current: null };
    
    const current = selectedAnalysisIndex < analysisHistory.length 
      ? new Date(analysisHistory[selectedAnalysisIndex].generated_at) 
      : null;
      
    let startOffset: number;
    switch (timeRange) {
      case '1h': startOffset = 60; break;
      case '4h': startOffset = 240; break;
      case '12h': startOffset = 720; break;
      case '24h': startOffset = 1440; break;
      case '7d': startOffset = 10080; break;
      default: startOffset = 240;
    }
    
    const start = analysisHistory.length > 0 
      ? new Date(analysisHistory[Math.min(analysisHistory.length - 1, startOffset)].generated_at)
      : null;
    
    const end = analysisHistory.length > 0 
      ? new Date(analysisHistory[0].generated_at)
      : null;
      
    return { start, end, current };
  };

  const selectedAnalysis = analysisHistory[selectedAnalysisIndex] || analysisHistory[timelinePosition];

  if (isLoading && analysisHistory.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-4 h-full flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-400">Cargando historial de análisis...</p>
      </div>
    );
  }
  
  if (error && analysisHistory.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-4 h-full">
        <h3 className="text-lg font-bold mb-3 border-b border-gray-700 pb-2">Análisis: {symbol}</h3>
        <div className="text-red-400 py-4">
          <p>{error}</p>
          <button 
            onClick={() => loadAnalysisHistory()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-gray-800 rounded-lg p-4 h-full max-h-[80vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-3 border-b border-gray-700 pb-2">
        <h3 className="text-lg font-bold">Análisis: {symbol}</h3>
        <div className="flex items-center space-x-2">
          <button 
            className={`px-2 py-1 text-xs rounded ${viewMode === 'table' ? 'bg-blue-600' : 'bg-gray-700'}`}
            onClick={() => setViewMode('table')}
          >
            Tabla
          </button>
          <button 
            className={`px-2 py-1 text-xs rounded ${viewMode === 'timeline' ? 'bg-blue-600' : 'bg-gray-700'}`}
            onClick={() => setViewMode('timeline')}
          >
            Línea de tiempo
          </button>
        </div>
      </div>
      
      {isLoading && analysisHistory.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-400">Cargando historial de análisis...</p>
        </div>
      ) : error && analysisHistory.length === 0 ? (
        <div className="text-red-400 py-4">
          <p>{error}</p>
          <button 
            onClick={() => loadAnalysisHistory()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Reintentar
          </button>
        </div>
      ) : analysisHistory.length === 0 ? (
        <div className="text-center py-6 text-gray-500">
          No hay datos de análisis disponibles
        </div>
      ) : viewMode === 'timeline' ? (
        <>
          <div className="flex justify-between items-center mb-3">
            <div className="text-sm text-gray-400">
              <select
                className="bg-gray-700 border border-gray-600 text-sm rounded px-2 py-1"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as any)}
              >
                <option value="1h">Última hora</option>
                <option value="4h">Últimas 4 horas</option>
                <option value="12h">Últimas 12 horas</option>
                <option value="24h">Último día</option>
                <option value="7d">Última semana</option>
              </select>
            </div>
            
            <div className="flex items-center">
              <input
                type="datetime-local"
                className="bg-gray-700 border border-gray-600 text-sm rounded px-2 py-1 max-w-[180px]"
                onChange={(e) => {
                  const date = new Date(e.target.value);
                  if (!isNaN(date.getTime())) {
                    goToSpecificTime(date);
                  }
                }}
              />
              <button 
                className="ml-1 bg-blue-600 p-1 rounded hover:bg-blue-700"
                onClick={() => goToSpecificTime(new Date())}
                title="Ir a ahora"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            </div>
          </div>
          
          <div className="mb-6 relative">
            {/* Etiquetas de dirección - Invertidas para alinear con la experiencia de usuario correcta */}
            <div className="flex justify-between text-xs text-gray-500 mb-1 px-1">
              <span>Pasado</span>
              <span>Presente</span>
            </div>

            {/* Línea de tiempo - Invertimos el orden de renderizado */}
            <div className="relative h-12 bg-gray-700 rounded-lg overflow-hidden">
              <div className="absolute inset-0 flex items-end">
                {/* Invertimos el array para que el más reciente esté a la derecha */}
                {[...analysisHistory].slice(0, 25).reverse().map((analysis, index) => {
                  // El índice real en el array original
                  const originalIndex = analysisHistory.length - 1 - index;
                  if (originalIndex < 0) return null; // Evitar índices negativos
                  
                  return (
                    <div 
                      key={analysis.id} 
                      className="flex-1 h-full flex items-end justify-center cursor-pointer group"
                      onClick={() => setTimelinePosition(originalIndex)}
                    >
                      <div 
                        className={`w-1 transition-all group-hover:bg-blue-400 group-hover:h-full ${
                          timelinePosition === originalIndex 
                            ? 'bg-blue-500 h-full' 
                            : originalIndex % 5 === 0 
                              ? 'bg-gray-500 h-3/4' 
                              : 'bg-gray-600 h-1/2'
                        }`} 
                      />
                      {index % 5 === 0 && (
                        <div className="absolute -bottom-5 text-xs text-gray-400 transform -translate-x-1/2">
                          {new Date(analysis.generated_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                      )}
                      {timelinePosition === originalIndex && (
                        <div className="absolute -top-6 text-xs text-blue-400 transform -translate-x-1/2 whitespace-nowrap bg-gray-800/80 px-1 rounded">
                          {formatDateTime(analysis.generated_at)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Controles de navegación - Invertimos los iconos para que coincidan con la dirección */}
            <div className="flex justify-center items-center mt-6 space-x-4">
              <button 
                className="bg-gray-700 hover:bg-gray-600 text-white rounded-full p-2 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => navigateTimeline('back')}
                disabled={timelinePosition >= analysisHistory.length - 1}
                title="Ver datos más antiguos (pasado)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
                <span className="sr-only">Más antiguo (pasado)</span>
              </button>
              
              <div className="text-sm font-medium text-gray-300 bg-gray-700/50 px-3 py-1 rounded-md whitespace-nowrap">
                {analysisHistory[timelinePosition] && formatDateTime(analysisHistory[timelinePosition].generated_at)}
              </div>
              
              <button
                className="bg-gray-700 hover:bg-gray-600 text-white rounded-full p-2 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => navigateTimeline('forward')}
                disabled={timelinePosition <= 0}
                title="Ver datos más recientes (presente)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
                <span className="sr-only">Más reciente (presente)</span>
              </button>
            </div>
            
            {/* Indicador de navegación más claro */}
            <div className="mt-2 text-center text-xs text-gray-500">
              <span>← Pasado</span>
              <span className="mx-2">|</span>
              <span>Presente →</span>
            </div>
          </div>
          
          {/* Indicadores de fecha seleccionada */}
          <div className="mb-4 text-center">
            <div className="inline-flex items-center bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full text-xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Mostrando datos del {analysisHistory[timelinePosition] && 
                new Date(analysisHistory[timelinePosition].generated_at).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
            </div>
          </div>
          
          {analysisHistory[timelinePosition] && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">Precio</p>
                  <p className="text-2xl font-bold">${safeNumberFormat(analysisHistory[timelinePosition]?.price)}</p>
                </div>
                <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">Recomendación</p>
                  <p className={`text-xl font-bold ${getRecommendationColor(analysisHistory[timelinePosition]?.recommendation)}`}>
                    {formatRecommendation(analysisHistory[timelinePosition]?.recommendation)}
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-700 p-2 rounded-lg shadow-inner text-center">
                  <div className="text-xs text-gray-400 mb-1">RSI</div>
                  <div className={`text-lg font-semibold ${
                    (analysisHistory[timelinePosition].indicators?.rsi?.value || 0) > 70 ? 'text-red-500' : 
                    (analysisHistory[timelinePosition].indicators?.rsi?.value || 0) < 30 ? 'text-green-500' : ''
                  }`}>
                    {safeToFixed(analysisHistory[timelinePosition].indicators?.rsi?.value, 1)}
                  </div>
                </div>
                
                <div className="bg-gray-700 p-2 rounded-lg shadow-inner text-center">
                  <div className="text-xs text-gray-400 mb-1">MACD</div>
                  <div className={`text-lg font-semibold ${
                    analysisHistory[timelinePosition].indicators?.macd?.histogram && 
                    analysisHistory[timelinePosition].indicators.macd.histogram > 0 
                      ? 'text-green-500' : 
                    analysisHistory[timelinePosition].indicators?.macd?.histogram && 
                    analysisHistory[timelinePosition].indicators.macd.histogram < 0 
                      ? 'text-red-500' : ''
                  }`}>
                    {safeToFixed(analysisHistory[timelinePosition].indicators?.macd?.histogram, 2)}
                  </div>
                </div>
                
                <div className="bg-gray-700 p-2 rounded-lg shadow-inner text-center">
                  <div className="text-xs text-gray-400 mb-1">BB %B</div>
                  <div className="text-lg font-semibold">
                    {safeToFixed(analysisHistory[timelinePosition].indicators?.bollinger?.percent_b, 2)}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">EMAs</p>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    <div>
                      <span className="text-gray-400">EMA9:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.ema?.ema9)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">EMA21:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.ema?.ema21)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">EMA50:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.ema?.ema50)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">EMA200:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.ema?.ema200)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">Estocástico</p>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    <div>
                      <span className="text-gray-400">%K:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.stochastic?.k)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">%D:</span>
                      <span className="ml-1">{safeToFixed(analysisHistory[timelinePosition].indicators?.stochastic?.d)}</span>
                    </div>
                    <div className="col-span-2 mt-1">
                      <span className={`text-xs ${getRecommendationColor(analysisHistory[timelinePosition].indicators?.stochastic?.signal)}`}>
                        Señal: {analysisHistory[timelinePosition].indicators?.stochastic?.signal}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                <p className="text-xs text-gray-400 mb-1">Condiciones de Mercado</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-gray-400">Tendencia:</span>
                    <span className={`ml-1 ${
                      analysisHistory[timelinePosition].market_condition.trend === 'BULLISH' 
                        ? 'text-green-500' 
                        : analysisHistory[timelinePosition].market_condition.trend === 'BEARISH' 
                          ? 'text-red-500' 
                          : 'text-yellow-500'
                    }`}>
                      {analysisHistory[timelinePosition].market_condition.trend}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Fuerza:</span>
                    <span className="ml-1">
                      {analysisHistory[timelinePosition].market_condition.trend_strength}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Volatilidad:</span>
                    <span className="ml-1">
                      {analysisHistory[timelinePosition].market_condition.volatility}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Momentum:</span>
                    <span className="ml-1">
                      {analysisHistory[timelinePosition].market_condition.momentum}
                    </span>
                  </div>
                </div>
              </div>
              
              {analysisHistory[timelinePosition].trade_suggestion && (
                <div className="bg-gray-700 p-3 rounded-lg shadow-inner">
                  <p className="text-xs text-gray-400 mb-1">Estrategia de Trading</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="col-span-2">
                      <span className="text-gray-400">Posición:</span>
                      <span className={`ml-1 ${
                        analysisHistory[timelinePosition].trade_suggestion.position === 'LONG' 
                          ? 'text-green-500 font-bold' 
                          : 'text-red-500 font-bold'
                      }`}>
                        {analysisHistory[timelinePosition].trade_suggestion.position === 'LONG' ? 'COMPRAR' : 'VENDER'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Stop Loss:</span>
                      <span className="ml-1 text-red-400">
                        ${safeNumberFormat(analysisHistory[timelinePosition].trade_suggestion.stop_loss)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">R:R:</span>
                      <span className="ml-1">
                        {analysisHistory[timelinePosition].trade_suggestion.risk_reward_ratio}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-400">Objetivos:</span>
                      <span className="ml-1 text-green-400">
                        {analysisHistory[timelinePosition].trade_suggestion.targets?.map((t, i) => 
                          `$${Number(t).toLocaleString()}${i < analysisHistory[timelinePosition].trade_suggestion!.targets.length - 1 ? ', ' : ''}`
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          
          {metadata && metadata.page < metadata.pages && (
            <button 
              onClick={loadMoreAnalysis}
              className="w-full mt-4 px-4 py-2 bg-gray-700 text-white text-sm rounded-md hover:bg-gray-600"
            >
              Cargar más datos históricos
            </button>
          )}
        </>
      ) : (
        <>
          <div className="mb-3 flex justify-between items-center">
            <div className="text-sm text-gray-400">
              {metadata && (
                <span>Mostrando {analysisHistory.length} de {metadata.count} registros</span>
              )}
            </div>
          </div>
          
          {/* Contenedor de tabla - eliminamos la referencia ref y clase de altura máxima */}
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="sticky top-0 bg-gray-800 z-10">
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left py-2 w-[140px]">Hora</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">RSI</th>
                  <th className="text-right">MACD</th>
                  <th className="text-center">Rec.</th>
                </tr>
              </thead>
              <tbody className="text-sm" onMouseLeave={handleMouseLeave}>
                {analysisHistory.map((analysis, index) => (
                  <tr 
                    key={analysis.id} 
                    className={`border-b border-gray-700/30 ${index === selectedAnalysisIndex ? 'bg-gray-700/50' : index === 0 ? 'bg-gray-700/30' : ''} hover:bg-gray-700/40 cursor-pointer`}
                    onMouseEnter={() => handleMouseEnter(index)}
                  >
                    <td className="py-2 whitespace-nowrap">{formatDateTime(analysis.generated_at)}</td>
                    <td className="text-right">${safeNumberFormat(analysis.price)}</td>
                    <td className={`text-right ${
                      (analysis.indicators?.rsi?.value || 0) > 70 ? 'text-red-500' : 
                      (analysis.indicators?.rsi?.value || 0) < 30 ? 'text-green-500' : ''
                    }`}>
                      {safeToFixed(analysis.indicators?.rsi?.value, 1)}
                    </td>
                    <td className={`text-right ${
                      analysis.indicators?.macd?.histogram && analysis.indicators.macd.histogram > 0 
                        ? 'text-green-500' : analysis.indicators?.macd?.histogram && analysis.indicators.macd.histogram < 0 
                        ? 'text-red-500' : ''
                    }`}>
                      {safeToFixed(analysis.indicators?.macd?.histogram, 2)}
                    </td>
                    <td className={`text-center font-medium ${getRecommendationColor(analysis.recommendation)}`}>
                      {analysis.recommendation === 'strong_buy' ? '++' : 
                       analysis.recommendation === 'buy' ? '+' :
                       analysis.recommendation === 'strong_sell' ? '--' :
                       analysis.recommendation === 'sell' ? '-' : '='}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Botón "Cargar más" y estado de carga */}
          <div className="mt-4 text-center">
            {isLoadingMore ? (
              <div className="py-2 flex justify-center items-center">
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500 mr-2"></div>
                <span className="text-sm text-gray-400">Cargando más registros...</span>
              </div>
            ) : (
              metadata && metadata.page < metadata.pages ? (
                <button 
                  onClick={loadMoreAnalysis}
                  className="w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors"
                >
                  Cargar más registros
                </button>
              ) : analysisHistory.length > 0 && (
                <p className="text-gray-500 text-xs py-2">
                  Has llegado al final de los registros disponibles
                </p>
              )
            )}
          </div>
          
          {/* Contenido del registro seleccionado */}
          {analysisHistory.length > 0 && selectedAnalysis && (
            <div className="mt-4 space-y-4 pt-2 border-t border-gray-700">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-gray-400">
                  {selectedAnalysisIndex === 0 ? 'Datos más recientes' : `Datos de ${formatDateTime(selectedAnalysis.generated_at)}`}
                </span>
                {selectedAnalysisIndex !== 0 && (
                  <button 
                    onClick={() => setSelectedAnalysisIndex(0)} 
                    className="text-xs text-blue-400 hover:underline"
                  >
                    Volver a datos recientes
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-700 p-2 rounded">
                  <p className="text-xs text-gray-400 mb-1">Precio</p>
                  <p className="font-bold">${safeNumberFormat(selectedAnalysis?.price)}</p>
                </div>
                <div className="bg-gray-700 p-2 rounded">
                  <p className="text-xs text-gray-400 mb-1">Recomendación</p>
                  <p className={`font-bold ${getRecommendationColor(selectedAnalysis?.recommendation || '')}`}>
                    {formatRecommendation(selectedAnalysis?.recommendation || '')}
                  </p>
                </div>
              </div>
              
              <div className="bg-gray-700 p-2 rounded">
                <p className="text-xs text-gray-400 mb-1">Indicadores</p>
                <div className="grid grid-cols-3 gap-2 mt-1 text-xs">
                  <div>
                    <span className="text-gray-400 block">RSI</span>
                    <span className={`${
                      (selectedAnalysis?.indicators?.rsi?.value || 0) > 70 ? 'text-red-500' : 
                      (selectedAnalysis?.indicators?.rsi?.value || 0) < 30 ? 'text-green-500' : ''
                    }`}>
                      {safeToFixed(selectedAnalysis?.indicators?.rsi?.value, 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">MACD</span>
                    <span className={`${
                      selectedAnalysis?.indicators?.macd?.histogram && selectedAnalysis.indicators.macd.histogram > 0 
                        ? 'text-green-500' : 
                      selectedAnalysis?.indicators?.macd?.histogram && selectedAnalysis.indicators.macd.histogram < 0 
                        ? 'text-red-500' : ''
                    }`}>
                      {safeToFixed(selectedAnalysis?.indicators?.macd?.histogram, 2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">BB %B</span>
                    <span>
                      {safeToFixed(selectedAnalysis?.indicators?.bollinger?.percent_b, 2)}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <span className="text-gray-400 block">EMA 9/21</span>
                    <span className="text-xs">
                      {safeToFixed(selectedAnalysis?.indicators?.ema?.ema9, 1)} / 
                      {safeToFixed(selectedAnalysis?.indicators?.ema?.ema21, 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Estocástico</span>
                    <span className="text-xs">
                      {safeToFixed(selectedAnalysis?.indicators?.stochastic?.k, 1)} /
                      {safeToFixed(selectedAnalysis?.indicators?.stochastic?.d, 1)}
                    </span>
                  </div>
                </div>
              </div>
              
              {metadata && metadata.page < metadata.pages && (
                <button
                  onClick={loadMoreAnalysis}
                  className="w-full mt-2 px-4 py-2 bg-gray-700 text-white text-sm rounded-md hover:bg-gray-600"
                >
                  Cargar más registros
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MarketAnalysis;
