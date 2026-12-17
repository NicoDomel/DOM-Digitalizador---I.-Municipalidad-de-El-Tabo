import React, { useState, useEffect } from 'react';
import { 
  X, 
  Monitor, 
  ShieldCheck, 
  Download, 
  CheckCircle2, 
  Sparkles, 
  ExternalLink,
  Laptop,
  Terminal,
  FileCode,
  ArrowRight,
  Archive,
  AlertTriangle,
  HelpCircle,
  FileCheck,
  Copy,
  Check,
  FolderOpen
} from 'lucide-react';
import { getShareableAppUrl, isDevPreviewOrigin } from '../utils/environment';

interface OfficeInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OfficeInstallModal: React.FC<OfficeInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'pwa' | 'zip' | 'exe'>('pwa');
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState<string | null>(null);

  const appUrl = getShareableAppUrl();
  const isUnpublishedDevOrigin = isDevPreviewOrigin();

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!isOpen) return null;

  const triggerToast = (msg: string) => {
    setDownloadSuccessMessage(msg);
    setTimeout(() => setDownloadSuccessMessage(null), 3500);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(appUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        triggerToast('¡App instalada correctamente en tu equipo!');
      }
      setDeferredPrompt(null);
    } else {
      handleCopyLink();
      triggerToast('Enlace copiado al portapapeles. Pégalo en Microsoft Edge o Chrome.');
    }
  };

  const handleDownloadZip = async () => {
    const { downloadZipFromMemory } = await import('../utils/officeFiles');
    downloadZipFromMemory();
    triggerToast('¡Descarga de DOM_Digitalizador_Paquete_Oficina.zip iniciada!');
  };

  const handleDownloadExe = async () => {
    const { downloadExeFromMemory } = await import('../utils/officeFiles');
    downloadExeFromMemory();
    triggerToast('¡Descarga de DOM_Digitalizador.exe iniciada!');
  };

  const handleDownloadSingle = async (
    filename: string,
    source: 'py' | 'BAT_INICIAR' | 'BAT_DESBLOQUEAR' | 'BAT_COMPILAR' | 'BAT_ACCESO_DIRECTO' | 'TXT_LEEME'
  ) => {
    const { downloadTextFile, ...files } = await import('../utils/officeFiles');
    if (source === 'py') {
      const { UPDATED_PYTHON_CODE } = await import('../dom_digitalizador_code');
      downloadTextFile(filename, UPDATED_PYTHON_CODE);
    } else {
      downloadTextFile(filename, files[source]);
    }
    triggerToast(`¡Archivo ${filename} descargado!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col max-h-[92vh] animate-scale-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#17375e] to-[#1e4e8c] text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 p-1.5 flex items-center justify-center shrink-0">
              <img 
                src="/assets/aistudio/Escudo_de_Armas_de_El_Tabo_00a1897e.svg" 
                alt="Escudo El Tabo" 
                className="w-full h-full object-contain drop-shadow"
              />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Instalación y Descargas para la Oficina (DOM El Tabo)
              </h3>
              <p className="text-xs text-blue-200 mt-0.5">
                Sin permisos de administrador • Sin advertencias de SmartScreen / App desconocida
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Toast Message */}
        {downloadSuccessMessage && (
          <div className="bg-emerald-600 text-white text-xs font-semibold py-2 px-4 flex items-center justify-between animate-fade-in shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>{downloadSuccessMessage}</span>
            </div>
            <button onClick={() => setDownloadSuccessMessage(null)} className="text-white/80 hover:text-white">
              ×
            </button>
          </div>
        )}

        {/* Tabs Bar */}
        <div className="flex border-b border-gray-200 bg-gray-50 px-5 pt-3 gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('pwa')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pwa'
                ? 'border-blue-700 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Monitor className="w-4 h-4 text-emerald-600" />
            <span>1. App de Escritorio PWA</span>
            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
              Recomendada
            </span>
          </button>

          <button
            onClick={() => setActiveTab('zip')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'zip'
                ? 'border-blue-700 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Archive className="w-4 h-4 text-purple-600" />
            <span>2. Descargar Paquete ZIP (Directo)</span>
          </button>

          <button
            onClick={() => setActiveTab('exe')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'exe'
                ? 'border-blue-700 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>3. Abrir .EXE sin SmartScreen</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: PWA Desktop App */}
          {activeTab === 'pwa' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold text-xs text-emerald-900">
                    ¿Por qué esta es la mejor opción para los computadores de la oficina?
                  </h4>
                  <p className="text-[11px] text-emerald-800 mt-1 leading-relaxed">
                    Al instalar desde <strong>Microsoft Edge</strong> o <strong>Chrome</strong> (los navegadores de los PC municipales), 
                    Windows no exige permisos de administrador y <strong>NUNCA muestra la alerta de "Aplicación desconocida / SmartScreen"</strong>. 
                    Se abre en su propia ventana independiente con el Escudo de El Tabo, exactamente igual a Word o Excel.
                  </p>
                </div>
              </div>

              {/* Step by Step Action Card */}
              <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-white shadow-xs">
                <h4 className="font-bold text-xs text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>Cómo instalarlo en 2 simples pasos desde cualquier PC:</span>
                </h4>

                <div className="space-y-2 text-xs">
                  {/* Step 1: Copy Link or Open in New Tab */}
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 text-xs">Paso 1: Abrir el enlace en Edge o Chrome</p>
                      <p className="text-[11px] text-gray-500 font-mono truncate max-w-sm mt-0.5" title={appUrl}>
                        {appUrl}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={handleCopyLink}
                        className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? '¡Enlace Copiado!' : 'Copiar Enlace'}</span>
                      </button>

                      <a
                        href={appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-[#3b8ed0] hover:bg-[#36719f] text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                      >
                        <span>Abrir en Pestaña Nueva</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  {isUnpublishedDevOrigin && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 leading-relaxed">
                      <strong>Nota para compartir en cualquier PC de la oficina:</strong> El enlace de arriba abre tu vista previa activa. Para generar el enlace público permanente que abre al instante en cualquier computador sin iniciar sesión en AI Studio, haz clic en <strong>Share</strong> (Compartir) o <strong>Deploy</strong> arriba a la derecha en AI Studio y comparte ese enlace.
                    </div>
                  )}

                  {/* Step 2: Click the Install Icon */}
                  <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold inline-flex items-center justify-center text-xs shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="space-y-1">
                      <p className="font-bold text-blue-950 text-xs">Paso 2: Haz clic en el ícono de instalación del navegador</p>
                      <p className="text-[11px] text-blue-900 leading-relaxed">
                        En la barra de direcciones de <strong>Microsoft Edge</strong> o <strong>Chrome</strong> (en la parte superior derecha, junto a la estrella de favoritos), 
                        haz clic en el ícono de <strong>"Instalar aplicación"</strong> (pantallita con flecha <span className="font-mono bg-white px-1 rounded border border-blue-200">⊞</span> o <span className="font-mono bg-white px-1 rounded border border-blue-200">+</span>) y confirma <strong>"Instalar"</strong>.
                      </p>
                      <p className="text-[10px] text-emerald-800 font-semibold pt-0.5">
                        ✓ Se creará de inmediato el acceso directo en el Escritorio con el Escudo de El Tabo.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleInstallClick}
                    className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Monitor className="w-4 h-4" />
                    <span>Instalar App en este PC Ahora</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Complete ZIP & Individual Files */}
          {activeTab === 'zip' && (
            <div className="space-y-4">
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 text-xs text-purple-900 flex items-start gap-3">
                <Archive className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-purple-950 mb-0.5">
                    Descarga Directa en Memoria (100% Inmune a Errores de Descarga)
                  </h4>
                  <p className="text-[11px] text-purple-800 leading-relaxed">
                    Este botón genera el archivo comprimido directamente en la memoria de tu navegador, garantizando que la descarga inicie al instante en cualquier computador.
                  </p>
                </div>
              </div>

              {/* Main EXE & ZIP Download Buttons */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <button
                    onClick={handleDownloadExe}
                    className="w-full sm:w-auto px-6 py-3 bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>DESCARGAR APLICACIÓN (.EXE) — 518 KB</span>
                  </button>

                  <button
                    onClick={handleDownloadZip}
                    className="w-full sm:w-auto px-6 py-3 bg-[#2fa84f] hover:bg-[#238a3d] text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>DESCARGAR PAQUETE (.ZIP) — 177 KB</span>
                  </button>
                </div>
                <p className="text-[11px] text-gray-600 text-center">
                  El archivo <strong className="font-mono text-blue-900">DOM_Digitalizador.exe</strong> contiene todos los archivos adentro y al abrirlo ejecuta automáticamente el programa con el Escudo de El Tabo y los 9 usuarios.
                </p>
              </div>

              {/* Individual File Downloads */}
              <div className="border border-gray-200 rounded-xl p-3.5 bg-white space-y-2.5">
                <h5 className="font-bold text-xs text-gray-800 flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-blue-600" />
                  <span>O descarga los archivos individualmente con 1 clic:</span>
                </h5>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {/* dom_digitalizador.py */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">dom_digitalizador.py</p>
                      <p className="text-[10px] text-gray-500">Script con escudo y 9 usuarios</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('dom_digitalizador.py', 'py')}
                      className="px-2 py-1 bg-[#3b8ed0] hover:bg-[#36719f] text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* Iniciar_DOM_Digitalizador.bat */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">Iniciar_DOM_Digitalizador.bat</p>
                      <p className="text-[10px] text-gray-500">Lanzador directo (sin SmartScreen)</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('Iniciar_DOM_Digitalizador.bat', 'BAT_INICIAR')}
                      className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* Desbloquear_SmartScreen.bat */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">Desbloquear_SmartScreen.bat</p>
                      <p className="text-[10px] text-gray-500">Quita alertas de Windows en 1 seg</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('Desbloquear_SmartScreen.bat', 'BAT_DESBLOQUEAR')}
                      className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* Crear_Acceso_Directo_Escritorio.bat */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">Crear_Acceso_Directo.bat</p>
                      <p className="text-[10px] text-gray-500">Crea icono en tu escritorio</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('Crear_Acceso_Directo_Escritorio.bat', 'BAT_ACCESO_DIRECTO')}
                      className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* Compilar_EXE.bat */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">Compilar_EXE.bat</p>
                      <p className="text-[10px] text-gray-500">Crea el .EXE localmente en 1 clic</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('Compilar_EXE.bat', 'BAT_COMPILAR')}
                      className="px-2 py-1 bg-gray-700 hover:bg-gray-800 text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* LEEME_OFICINA.txt */}
                  <div className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-gray-800 text-[11px] truncate">LEEME_OFICINA.txt</p>
                      <p className="text-[10px] text-gray-500">Guía de uso para funcionarios</p>
                    </div>
                    <button
                      onClick={() => handleDownloadSingle('LEEME_OFICINA.txt', 'TXT_LEEME')}
                      className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white text-[11px] font-semibold rounded shrink-0 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Bajar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: How to unblock EXE */}
          {activeTab === 'exe' && (
            <div className="space-y-4 text-xs">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-amber-900 leading-relaxed flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs text-amber-950 mb-0.5">
                    ¿Por qué Windows muestra la pantalla azul de "Windows protegió su PC"?
                  </h4>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Windows marca todo archivo <code className="bg-amber-100 font-mono px-1 rounded">.exe</code> descargado como "procedente de internet". 
                    Si no fue firmado con un certificado comercial de pago, SmartScreen muestra esa alerta.
                  </p>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-white">
                <h4 className="font-bold text-gray-900">
                  Las 2 formas oficiales de abrir el .exe sin advertencias en la oficina:
                </h4>

                <div className="space-y-3 text-[11px]">
                  <div className="p-3 bg-blue-50/70 rounded-lg border border-blue-200">
                    <p className="font-bold text-blue-900 text-xs mb-1">
                      Método 1: Marcar "Desbloquear" en Propiedades (permanente)
                    </p>
                    <ol className="list-decimal list-inside space-y-1 text-blue-800">
                      <li>Haz <strong>clic derecho</strong> sobre el archivo <code className="bg-white px-1 font-mono rounded">DOM_Digitalizador.exe</code>.</li>
                      <li>Selecciona <strong>Propiedades</strong>.</li>
                      <li>En la pestaña <em>General</em> (abajo), marca la casilla: <strong>"Desbloquear" (Unblock)</strong>.</li>
                      <li>Presiona <strong>Aceptar</strong>. ¡Windows nunca más volverá a mostrar la advertencia en ese PC!</li>
                    </ol>
                  </div>

                  <div className="p-3 bg-emerald-50/70 rounded-lg border border-emerald-200">
                    <p className="font-bold text-emerald-900 text-xs mb-1">
                      Método 2: Usar Desbloquear_SmartScreen.bat
                    </p>
                    <p className="text-emerald-800 leading-relaxed">
                      Haz doble clic sobre el archivo <code className="bg-white px-1 font-mono rounded">Desbloquear_SmartScreen.bat</code> que incluimos. 
                      Ejecutará el comando oficial de Windows <code className="bg-white px-1 font-mono rounded">Unblock-File</code> y removerá la alerta en 1 segundo.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleDownloadSingle('Desbloquear_SmartScreen.bat', 'BAT_DESBLOQUEAR')}
                    className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Desbloquear_SmartScreen.bat</span>
                  </button>

                  <button
                    onClick={() => handleDownloadSingle('Compilar_EXE.bat', 'BAT_COMPILAR')}
                    className="inline-flex items-center gap-1.5 bg-[#17375e] hover:bg-[#1f4a7d] text-white px-3 py-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Compilar_EXE.bat</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-gray-500">
            Dirección de Obras Municipales • I. Municipalidad de El Tabo
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
