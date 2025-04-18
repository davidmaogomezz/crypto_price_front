"use client";

import React, { useEffect, useRef, useState } from "react";
import { logDebug, logError } from "@/utils/debug";

interface TradingViewChartProps {
  symbol: string;
  interval?: string;
  showRSI?: boolean;
  showBollinger?: boolean;
  onPriceUpdate?: (price: number) => void;
}

declare global {
  interface Window {
    TradingView: any;
  }
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({
  symbol,
  interval = "1",
  showRSI = true,
  showBollinger = true,
  onPriceUpdate,
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Función para cargar el script de TradingView
  const loadScript = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.TradingView) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.id = "tradingview-widget-script";
      script.src = "https://s3.tradingview.com/tv.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = (error) => reject(error);
      document.head.appendChild(script);
    });
  };

  useEffect(() => {
    let containerElement: HTMLDivElement | null = null;

    const cleanupWidget = () => {
      if (widgetRef.current) {
        try {
          // Limpiar el contenedor antes de crear un nuevo widget
          if (chartContainerRef.current) {
            chartContainerRef.current.innerHTML = "";
          }
          widgetRef.current = null;
        } catch (e) {
          logError("Error al limpiar el widget", e);
        }
      }
    };

    const initWidget = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Limpiar el widget anterior si existe
        cleanupWidget();

        // Cargar el script de TradingView
        await loadScript();

        // Verificar si el contenedor de referencia existe
        if (!chartContainerRef.current) {
          setError("Contenedor de gráfico no encontrado");
          setIsLoading(false);
          return;
        }

        // Limpiar el contenedor para asegurarnos de que esté vacío
        chartContainerRef.current.innerHTML = "";

        // Crear un contenedor para el widget de TradingView
        containerElement = document.createElement("div");
        containerElement.id = "tradingview_chart_container";
        containerElement.style.width = "100%";
        containerElement.style.height = "100%";
        containerElement.style.minHeight = "100%"; // Asegurar altura mínima
        containerElement.style.position = "absolute"; // Asegurar que ocupa todo el espacio

        // Añadir el contenedor al DOM
        chartContainerRef.current.appendChild(containerElement);

        // Estudios a mostrar
        const studies = [];

        // Añadir RSI con configuración personalizada
        if (showRSI) {
          studies.push({
            id: "RSI@tv-basicstudies",
            inputs: {
              length: 14,
              overbought: 70,
              oversold: 30,
            },
          });
        }

        // Añadir Bollinger Bands si está habilitado
        if (showBollinger) {
          studies.push({
            id: "BB@tv-basicstudies",
            inputs: {
              length: 20,
              stdDev: 2,
            },
          });
        }

        // Añadir medias móviles simples siempre
        studies.push({
          id: "MASimple@tv-basicstudies",
          inputs: {
            length: 9,
            color: "#00FF00", // Verde brillante para SMA9
          },
        });

        studies.push({
          id: "MASimple@tv-basicstudies",
          inputs: {
            length: 21,
            color: "#FF00FF", // Magenta para SMA21
          },
        });

        // Crear el widget
        const widget = new window.TradingView.widget({
          container_id: "tradingview_chart_container",
          autosize: true,
          width: "100%",
          symbol: `BINANCE:${symbol}`,
          interval: interval,
          timezone: "America/Bogota",
          theme: "dark",
          style: "1",
          locale: "es",
          toolbar_bg: "#1f2937",
          enable_publishing: false,
          save_image: false,
          studies: studies,
          studies_overrides: {
            "RSI.upperLimit": 70,
            "RSI.lowerLimit": 30,
            "RSI.plottype": "line",
            "RSI.linewidth": 2,
            "RSI.color": "#FFD700", // Dorado para RSI
            "RSI.overbought.color": "#FF4444", // Rojo para sobrecompra
            "RSI.oversold.color": "#44FF44", // Verde para sobreventa
            "MA.1.linewidth": 3, // Línea más gruesa para SMA9
            "MA.2.linewidth": 3, // Línea más gruesa para SMA21
          },
          fullscreen: true,
          height: "100%",
          hide_legend: false,
          hide_top_toolbar: false,
          hide_side_toolbar: false,
          withdateranges: true,
          allow_symbol_change: true,
        });

        // Asegurarse de que el widget se redimensione cuando cambie el tamaño de la ventana
        window.addEventListener("resize", () => {
          if (widget && widget.resize) {
            widget.resize();
          }
        });

        // Guardar referencia al widget
        widgetRef.current = widget;

        logDebug("TradingView widget inicializado correctamente", symbol);

        // Cuando el iframe se haya cargado, ocultar el spinner
        const checkIfWidgetLoaded = setInterval(() => {
          const iframe = document.querySelector(
            "#tradingview_chart_container iframe"
          );
          if (iframe) {
            clearInterval(checkIfWidgetLoaded);
            setIsLoading(false);
          }
        }, 100);

        // Timeout de seguridad por si acaso
        setTimeout(() => {
          setIsLoading(false);
        }, 5000);
      } catch (error) {
        logError("Error al inicializar el widget", error);
        setError("No se pudo cargar el gráfico de TradingView");
        setIsLoading(false);
      }
    };

    initWidget();

    // Limpieza al desmontar el componente
    return () => {
      cleanupWidget();
      // Eliminar event listeners
      window.removeEventListener("resize", () => {
        if (widgetRef.current && widgetRef.current.resize) {
          widgetRef.current.resize();
        }
      });
    };
  }, [symbol, interval, showRSI, showBollinger]);

  useEffect(() => {
    // Simular obtención de precio inicial (esto dependerá de tu implementación actual)
    const initialPrice = 50000; // Un valor por defecto

    // Enviar precio al componente padre
    if (onPriceUpdate) {
      onPriceUpdate(initialPrice);
    }

    // Configurar un listener para actualizaciones de precio desde TradingView
    const handlePriceUpdate = (price: number) => {
      if (onPriceUpdate) {
        onPriceUpdate(price);
      }
    };

    // Suponiendo que tienes algún método para obtener actualizaciones de precio
    // Aquí deberías conectar tu listener actual

    return () => {
      // Limpiar listener si es necesario
    };
  }, [onPriceUpdate, symbol]);

  return (
    <div className="relative w-full h-full bg-gray-800 rounded-lg overflow-hidden">
      {/* Contenedor del gráfico - asegurar que ocupa todo el espacio */}
      <div ref={chartContainerRef} className="absolute inset-0 w-full h-full" />

      {/* Spinner de carga */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-70 z-10">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-gray-300">Cargando gráfico...</p>
          </div>
        </div>
      )}

      {/* Mensaje de error */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-70 z-10">
          <div className="bg-red-900/50 border border-red-500 rounded-lg p-4 max-w-md text-center">
            <p className="text-red-200 mb-2">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingViewChart;
