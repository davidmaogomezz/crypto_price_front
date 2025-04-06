import Image from "next/image";

export default function Home() {
  return (
    <div className="grid grid-rows-[80px_1fr_60px] items-center justify-items-center min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
      <header className="w-full flex justify-between items-center row-start-1">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-md bg-blue-600 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold">CryptoBot Trading</h1>
        </div>
        <nav className="hidden sm:flex gap-6">
          <a href="#caracteristicas" className="hover:text-blue-400 transition-colors">Características</a>
          <a href="#como-funciona" className="hover:text-blue-400 transition-colors">Cómo Funciona</a>
          <a href="#precios" className="hover:text-blue-400 transition-colors">Precios</a>
          <a href="#contacto" className="hover:text-blue-400 transition-colors">Contacto</a>
        </nav>
      </header>

      <main className="flex flex-col gap-[48px] row-start-2 items-center max-w-5xl mx-auto text-center">
        <section className="space-y-6 py-10">
          <h2 className="text-5xl font-bold leading-tight">
            Trading Automatizado con Inteligencia Artificial
          </h2>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Nuestros bots de trading operan 24/7 con estrategias avanzadas para maximizar tus inversiones en el mercado de criptomonedas.
          </p>
          <div className="flex gap-4 items-center justify-center flex-col sm:flex-row mt-8">
            <a
              className="rounded-md border-0 transition-colors flex items-center justify-center bg-blue-600 text-white gap-2 hover:bg-blue-700 font-medium text-base h-12 px-8 w-full sm:w-auto"
              href="/registro"
            >
              Comenzar Ahora
            </a>
            <a
              className="rounded-md border border-solid border-blue-500 transition-colors flex items-center justify-center bg-transparent hover:bg-blue-900/20 font-medium text-base h-12 px-8 w-full sm:w-auto"
              href="/demo"
            >
              Ver Demostración
            </a>
          </div>
        </section>

        <section id="caracteristicas" className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full py-10">
          <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-700 hover:border-blue-500 transition-colors">
            <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Trading 24/7</h3>
            <p className="text-gray-300">Nuestros bots nunca duermen, operando continuamente para aprovechar cada oportunidad del mercado.</p>
          </div>
          
          <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-700 hover:border-blue-500 transition-colors">
            <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Seguridad Garantizada</h3>
            <p className="text-gray-300">Protección de tu inversión con las más estrictas medidas de seguridad del mercado.</p>
          </div>
          
          <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-700 hover:border-blue-500 transition-colors">
            <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Estrategias Personalizables</h3>
            <p className="text-gray-300">Adapta los parámetros de trading a tu perfil de riesgo y objetivos de inversión.</p>
          </div>
        </section>

        <section id="como-funciona" className="w-full py-10 space-y-8">
          <h2 className="text-3xl font-bold">Cómo Funcionan Nuestros Bots</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 text-left">
              <div className="space-y-2">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">1</span>
                  Análisis de Mercado
                </h3>
                <p className="text-gray-300 pl-10">Nuestros algoritmos analizan constantemente los mercados para identificar patrones y tendencias.</p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">2</span>
                  Toma de Decisiones
                </h3>
                <p className="text-gray-300 pl-10">Basándose en datos históricos y análisis en tiempo real, los bots determinan cuándo operar.</p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">3</span>
                  Ejecución Automática
                </h3>
                <p className="text-gray-300 pl-10">Las operaciones se ejecutan automáticamente sin necesidad de intervención manual.</p>
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              {/* Reemplazando la imagen por un SVG de gráfico de trading */}
              <div className="h-[300px] w-full p-4 flex items-center justify-center">
                <svg viewBox="0 0 500 300" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                  {/* Línea de cuadrícula */}
                  <g stroke="#444" strokeWidth="0.5">
                    {[0, 1, 2, 3, 4, 5, 6].map(i => (
                      <line key={`h-${i}`} x1="0" y1={i * 50} x2="500" y2={i * 50} />
                    ))}
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                      <line key={`v-${i}`} x1={i * 50} y1="0" x2={i * 50} y2="300" />
                    ))}
                  </g>

                  <path 
                    d="M0,240 C20,220 40,180 60,190 C80,210 100,170 120,150 C140,130 160,140 180,100 C200,80 220,90 240,60 C260,70 280,40 300,50 C320,40 340,80 360,90 C380,100 400,120 420,110 C440,90 460,70 480,60 L500,70" 
                    fill="none" 
                    stroke="#3b82f6" 
                    strokeWidth="3" 
                  />

                  {/* Línea de volumen (verde) */}
                  <path 
                    d="M0,280 C20,270 40,260 60,275 C80,265 100,260 120,270 C140,280 160,250 180,240 C200,230 220,240 240,220 C260,240 280,210 300,230 C320,220 340,240 360,250 C380,260 400,250 420,260 C440,240 460,230 480,240 L500,250" 
                    fill="none" 
                    stroke="#10b981" 
                    strokeWidth="2" 
                  />

                  {/* Puntos de datos en la línea */}
                  {[240, 220, 180, 190, 150, 140, 100, 80, 90, 60, 70, 40, 50, 40, 80, 90, 100, 120, 110, 90, 70, 60, 70].map((y, i) => (
                    <circle 
                      key={`dot-${i}`} 
                      cx={i * 20} 
                      cy={y} 
                      r="3" 
                      fill="#3b82f6" 
                    />
                  ))}

                  {/* Etiquetas de precios */}
                  <text x="10" y="20" fill="#fff" fontSize="12">$64,200</text>
                  <text x="10" y="70" fill="#fff" fontSize="12">$61,500</text>
                  <text x="10" y="120" fill="#fff" fontSize="12">$58,700</text>
                  <text x="10" y="170" fill="#fff" fontSize="12">$55,300</text>
                  <text x="10" y="220" fill="#fff" fontSize="12">$52,800</text>
                  <text x="10" y="270" fill="#fff" fontSize="12">$50,000</text>

                  {/* Etiquetas de tiempo */}
                  <text x="50" y="290" fill="#fff" fontSize="10">12h</text>
                  <text x="150" y="290" fill="#fff" fontSize="10">18h</text>
                  <text x="250" y="290" fill="#fff" fontSize="10">00h</text>
                  <text x="350" y="290" fill="#fff" fontSize="10">06h</text>
                  <text x="450" y="290" fill="#fff" fontSize="10">12h</text>
                </svg>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="row-start-3 w-full border-t border-gray-800 pt-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2023 CryptoBot Trading. Todos los derechos reservados.</p>
          <div className="flex gap-4">
            <a href="/terminos" className="text-gray-400 hover:text-white">Términos de Servicio</a>
            <a href="/privacidad" className="text-gray-400 hover:text-white">Política de Privacidad</a>
            <a href="/contacto" className="text-gray-400 hover:text-white">Contacto</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
