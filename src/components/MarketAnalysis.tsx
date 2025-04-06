'use client';

import React from 'react';

interface MarketAnalysisProps {
  symbol: string;
}

// Datos simulados para el análisis del mercado
const getMarketAnalysis = (symbol: string) => {
  // En una aplicación real, estos datos vendrían de una API
  const analyses = {
    'BTCUSDT': {
      trend: 'Alcista',
      strength: 'Fuerte',
      support: '$61,500',
      resistance: '$64,200',
      rsi: '62.5',
      macd: 'Positivo',
      volume: '↑ 12.4%',
      sentiment: 'Mayormente Bullish',
      recommendation: 'Comprar'
    },
    'ETHUSDT': {
      trend: 'Alcista',
      strength: 'Moderada',
      support: '$2,950',
      resistance: '$3,120',
      rsi: '58.3',
      macd: 'Positivo',
      volume: '↑ 8.2%',
      sentiment: 'Neutral a Bullish',
      recommendation: 'Mantener/Comprar'
    },
    'BNBUSDT': {
      trend: 'Lateral',
      strength: 'Baja',
      support: '$520',
      resistance: '$560',
      rsi: '49.7',
      macd: 'Neutral',
      volume: '↓ 3.1%',
      sentiment: 'Neutral',
      recommendation: 'Mantener'
    },
    'SOLUSDT': {
      trend: 'Alcista',
      strength: 'Muy Fuerte',
      support: '$132',
      resistance: '$150',
      rsi: '72.1',
      macd: 'Muy Positivo',
      volume: '↑ 28.6%',
      sentiment: 'Fuertemente Bullish',
      recommendation: 'Comprar'
    },
    'ADAUSDT': {
      trend: 'Bajista',
      strength: 'Débil',
      support: '$0.48',
      resistance: '$0.52',
      rsi: '38.4',
      macd: 'Negativo',
      volume: '↓ 7.8%',
      sentiment: 'Mayormente Bearish',
      recommendation: 'Vender/Mantener'
    }
  };
  
  return analyses[symbol as keyof typeof analyses] || analyses['BTCUSDT'];
};

const MarketAnalysis: React.FC<MarketAnalysisProps> = ({ symbol }) => {
  const analysis = getMarketAnalysis(symbol);
  
  // Determinar color de la recomendación
  const getRecommendationColor = (rec: string) => {
    if (rec.includes('Comprar')) return 'text-green-500';
    if (rec.includes('Vender')) return 'text-red-500';
    return 'text-yellow-500';  // Mantener
  };
  
  return (
    <div className="bg-gray-800 rounded-lg p-4 h-full max-h-[80vh] overflow-y-auto">
      <h3 className="text-lg font-bold mb-3 border-b border-gray-700 pb-2">Análisis: {symbol}</h3>
      
      <div className="space-y-3 text-sm">
        <div>
          <span className="text-gray-400 block">Tendencia</span>
          <span className={`font-medium ${analysis.trend === 'Alcista' ? 'text-green-500' : analysis.trend === 'Bajista' ? 'text-red-500' : 'text-yellow-500'}`}>
            {analysis.trend} ({analysis.strength})
          </span>
        </div>
        
        <div>
          <span className="text-gray-400 block">S/R</span>
          <span className="font-medium">
            {analysis.support} / {analysis.resistance}
          </span>
        </div>
        
        <div>
          <span className="text-gray-400 block">RSI</span>
          <span className={`font-medium ${
            parseInt(analysis.rsi) > 70 ? 'text-red-500' : 
            parseInt(analysis.rsi) < 30 ? 'text-green-500' : 'text-blue-400'
          }`}>
            {analysis.rsi}
          </span>
        </div>
        
        <div>
          <span className="text-gray-400 block">MACD</span>
          <span className={`font-medium ${
            analysis.macd.includes('Positivo') ? 'text-green-500' : 
            analysis.macd.includes('Negativo') ? 'text-red-500' : 'text-yellow-500'
          }`}>
            {analysis.macd}
          </span>
        </div>
        
        <div>
          <span className="text-gray-400 block">Volumen</span>
          <span className="font-medium">
            {analysis.volume}
          </span>
        </div>
        
        <div className="border-t border-gray-700 pt-2 mt-2">
          <span className="text-gray-400 block">Recomendación</span>
          <span className={`text-lg font-bold ${getRecommendationColor(analysis.recommendation)}`}>
            {analysis.recommendation}
          </span>
        </div>
      </div>
    </div>
  );
};

export default MarketAnalysis;
