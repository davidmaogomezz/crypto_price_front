'use client';

import React from 'react';

interface CryptoSelectorProps {
  selectedSymbol: string;
  onSymbolChange: (symbol: string) => void;
  availableSymbols: { id: string; name: string }[];
}

const CryptoSelector: React.FC<CryptoSelectorProps> = ({
  selectedSymbol,
  onSymbolChange,
  availableSymbols
}) => {
  return (
    <div className="flex flex-wrap gap-2">
      {availableSymbols.map((symbol) => (
        <button
          key={symbol.id}
          className={`px-3 py-1 rounded-md text-sm transition-colors ${
            selectedSymbol === symbol.id
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
          onClick={() => onSymbolChange(symbol.id)}
        >
          {symbol.name}
        </button>
      ))}
    </div>
  );
};

export default CryptoSelector;
