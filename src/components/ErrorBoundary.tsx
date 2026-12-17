import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al cargar la interfaz.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary capturó un fallo de renderizado:', error);
  }

  handleRecover = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cleanup errors and force reload
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#ebebeb] flex items-center justify-center p-6 font-sans">
          <div className="bg-white border border-gray-200 rounded-xl shadow-lg max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#17375e]">
                Se interrumpió la carga de DOM Digitalizador
              </h1>
              <p className="text-xs text-gray-600 mt-1">
                Es probable que el navegador tenga una versión en caché desactualizada.
              </p>
            </div>
            {this.state.message && (
              <p className="text-[11px] font-mono bg-gray-50 border border-gray-200 rounded p-2 text-gray-700 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-bold py-2.5 px-4 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Limpiar caché y recargar</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
