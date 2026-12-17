import React, { useState } from 'react';
import { 
  Code, 
  Copy, 
  Check, 
  Download, 
  CheckCircle2, 
  Shield, 
  Layers, 
  Sparkles,
  FileCode,
  Search,
  ExternalLink,
  Split
} from 'lucide-react';
import { UPDATED_PYTHON_CODE } from '../dom_digitalizador_code';

export const PythonCodeViewer: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [activeTab, setActiveTab] = useState<'complete' | 'diff'>('complete');

  const handleCopy = () => {
    navigator.clipboard.writeText(UPDATED_PYTHON_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadPy = () => {
    const blob = new Blob([UPDATED_PYTHON_CODE], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dom_digitalizador.py';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const lines = UPDATED_PYTHON_CODE.split('\n');
  const filteredLines = searchCode 
    ? lines.map((l: string, i: number) => ({ text: l, num: i + 1 })).filter((item: { text: string; num: number }) => item.text.toLowerCase().includes(searchCode.toLowerCase()))
    : null;

  return (
    <div className="space-y-4">
      {/* Modification Summary Card */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-xs p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-sm text-[#17375e]">
                Resumen de Cambios Aplicados al Código Python
              </h3>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Script optimizado para CustomTkinter con integración completa del Escudo de El Tabo y ROL por defecto.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 bg-[#3b8ed0] hover:bg-[#36719f] text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors shadow-xs"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>¡Código Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Código Python</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadPy}
              className="inline-flex items-center gap-1.5 bg-[#2fa84f] hover:bg-[#238a3d] text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar .py</span>
            </button>

            <button
              onClick={async () => {
                const { downloadZipFromMemory } = await import('../utils/officeFiles');
                downloadZipFromMemory();
              }}
              className="inline-flex items-center gap-1.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
              title="Descargar paquete completo ZIP"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar Paquete ZIP</span>
            </button>

            <button
              onClick={async () => {
                const { downloadTextFile, BAT_INICIAR } = await import('../utils/officeFiles');
                downloadTextFile('Iniciar_DOM_Digitalizador.bat', BAT_INICIAR);
              }}
              className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors shadow-xs cursor-pointer"
              title="Lanzador para Windows sin SmartScreen"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Lanzador .bat</span>
            </button>

            <a
              href="/assets/aistudio/escudo_el_tabo.png"
              download="escudo_el_tabo.png"
              className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold px-3 py-2 rounded-lg border border-gray-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-gray-600" />
              <span>Logo PNG</span>
            </a>
          </div>
        </div>

        {/* 4 Main Modifications highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-blue-700 shrink-0" />
              <h4 className="font-bold text-xs text-blue-900">
                1. Logo Superior Izquierda
              </h4>
            </div>
            <p className="text-[11px] text-blue-800 leading-relaxed">
              Incrustado en <code className="bg-white/80 px-1 rounded text-blue-900 font-mono">LOGO_B64</code> con soporte local de <code className="bg-white/80 px-1 rounded text-blue-900 font-mono">escudo_el_tabo.png</code>.
            </p>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <h4 className="font-bold text-xs text-emerald-900">
                2. ROL Predeterminado
              </h4>
            </div>
            <p className="text-[11px] text-emerald-800 leading-relaxed">
              En Identificación Territorial se quitaron las 3 opciones de radio y se fijó <code className="bg-white/80 px-1 rounded text-emerald-900 font-mono">1_ROL</code>.
            </p>
          </div>

          <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <h4 className="font-bold text-xs text-amber-900">
                3. Lista de Usuarios
              </h4>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Menú desplegable con los 9 funcionarios: Matias T., Felipe O., Maria Jesús, Paulina N., Fabiola C., Nicolás A., Sebastián A., Carla E., Juan.
            </p>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-indigo-700 shrink-0" />
              <h4 className="font-bold text-xs text-indigo-900">
                4. App sin Bloqueos
              </h4>
            </div>
            <p className="text-[11px] text-indigo-800 leading-relaxed">
              Modo PWA de escritorio y lanzador <code className="bg-white/80 px-1 rounded text-indigo-900 font-mono">.bat</code> directo sin advertencia de SmartScreen.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs: Complete Code vs Diff */}
      <div className="flex items-center gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('complete')}
          className={`px-4 py-2 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'complete'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Código Python Completo (Listo para Ejecutar)
        </button>
        <button
          onClick={() => setActiveTab('diff')}
          className={`px-4 py-2 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'diff'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Comparativa de Cambios (Antes vs Después)
        </button>
      </div>

      {activeTab === 'diff' ? (
        /* DIFF COMPARISON VIEW */
        <div className="space-y-4">
          {/* Diff Section 1: Logo */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-xs">
            <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <span className="text-xs font-bold text-[#17375e]">
                1. Incorporación del Logo Municipal en Base64 y función cargar_logo()
              </span>
              <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-semibold">
                Barra Lateral Superior
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200 font-mono text-[11px]">
              <div className="p-3 bg-red-50/40">
                <p className="text-red-700 font-bold mb-2 font-sans text-xs">ANTES (Fallaba porque LOGO_B64 no estaba definido):</p>
                <pre className="text-gray-700 whitespace-pre-wrap overflow-x-auto leading-relaxed">
{`def cargar_logo(ancho=150):
    try:
        import base64
        import io
        from PIL import Image
        # LOGO_B64 no existía, arrojaba NameError
        img = Image.open(io.BytesIO(base64.b64decode("".join(LOGO_B64))))
        alto = max(1, int(img.height * ancho / img.width))
        return ctk.CTkImage(...)
    except Exception:
        return None  # Quedaba vacío`}
                </pre>
              </div>

              <div className="p-3 bg-emerald-50/40">
                <p className="text-emerald-700 font-bold mb-2 font-sans text-xs">DESPUÉS (Logo oficial incrustado + archivo local):</p>
                <pre className="text-gray-800 whitespace-pre-wrap overflow-x-auto leading-relaxed">
{`LOGO_B64 = """iVBORw0KGgoAAAA...""" # Escudo El Tabo

def cargar_logo(ancho=115):
    try:
        # 1. Busca escudo_el_tabo.png si existe
        # 2. O decodifica el base64 incrustado
        if img is None and LOGO_B64:
            img = Image.open(io.BytesIO(base64.b64decode(LOGO_B64)))
        alto = max(1, int(img.height * ancho / img.width))
        return ctk.CTkImage(light_image=img, dark_image=img, size=(ancho, alto))
    except Exception as e:
        return None`}
                </pre>
              </div>
            </div>
          </div>

          {/* Diff Section 2: Identificacion Territorial */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-xs">
            <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <span className="text-xs font-bold text-[#17375e]">
                2. "2. Identificación Territorial" sin opciones de radio y ROL por defecto
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold">
                Simplificación de Tarjeta
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200 font-mono text-[11px]">
              <div className="p-3 bg-red-50/40">
                <p className="text-red-700 font-bold mb-2 font-sans text-xs">ANTES (3 radio buttons con ROL, MATRIZ, TRIBUTARIO):</p>
                <pre className="text-gray-700 whitespace-pre-wrap overflow-x-auto leading-relaxed">
{`radios = ctk.CTkFrame(c2, fg_color="transparent")
radios.pack(anchor="w", padx=16, pady=(0, 10))
for k in CATEGORIAS_ROL.keys():
    ctk.CTkRadioButton(
        radios,
        text=k,
        variable=self.rol_tipo_var,
        value=k,
        text_color=COLOR_TEXTO,
        fg_color=COLOR_AZUL,
        hover_color=COLOR_AZUL_HOVER,
    ).pack(side="left", padx=(0, 28))`}
                </pre>
              </div>

              <div className="p-3 bg-emerald-50/40">
                <p className="text-emerald-700 font-bold mb-2 font-sans text-xs">DESPUÉS (Eliminados los 3 radios, ROL predeterminado):</p>
                <pre className="text-gray-800 whitespace-pre-wrap overflow-x-auto leading-relaxed">
{`# Radio buttons eliminados por requerimiento
c2_header = ctk.CTkFrame(c2, fg_color="transparent")
c2_header.pack(fill="x", padx=16, pady=(14, 10))
self._titulo_tarjeta(c2_header, "2. Identificación Territorial").pack(side="left")

# Badge oficial que confirma ROL como predeterminado
ctk.CTkLabel(
    c2_header,
    text="Predeterminado: ROL",
    font=("Segoe UI", 10, "bold"),
    text_color=COLOR_AZUL_HOVER,
    fg_color="#E3EEF8",
    corner_radius=4,
    padx=8,
    pady=2,
).pack(side="right")
# self.rol_tipo_var = tk.StringVar(value="ROL")`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* COMPLETE CODE VIEW */
        <div className="bg-[#1e1e1e] rounded-lg border border-gray-700 overflow-hidden shadow-lg">
          {/* Top Code Bar */}
          <div className="p-3 bg-[#2d2d2d] border-b border-[#3e3e3e] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-gray-300">
              <FileCode className="w-4 h-4 text-blue-400" />
              <span className="font-mono font-bold text-white">dom_digitalizador.py</span>
              <span className="text-[11px] text-gray-400">({lines.length} líneas)</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchCode}
                  onChange={e => setSearchCode(e.target.value)}
                  placeholder="Buscar en el código..."
                  className="bg-[#1e1e1e] text-gray-200 border border-gray-600 rounded pl-8 pr-2 py-1 text-xs focus:outline-none focus:border-blue-400 w-44"
                />
              </div>

              <button
                onClick={handleCopy}
                className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-2.5 py-1 rounded text-xs flex items-center gap-1 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
          </div>

          {/* Code Body */}
          <div className="p-4 overflow-x-auto max-h-[600px] overflow-y-auto font-mono text-[11px] leading-5 text-gray-300 selection:bg-blue-900 selection:text-white">
            {filteredLines ? (
              <div className="space-y-0.5">
                <p className="text-yellow-400 text-xs mb-2">
                  Líneas que coinciden con "{searchCode}" ({filteredLines.length} resultados):
                </p>
                {filteredLines.map((item) => (
                  <div key={item.num} className="flex gap-4 hover:bg-white/5 py-0.5 px-1 rounded">
                    <span className="text-gray-600 select-none w-10 text-right shrink-0">{item.num}</span>
                    <span className="text-gray-200 whitespace-pre">{item.text}</span>
                  </div>
                ))}
              </div>
            ) : (
              <pre className="whitespace-pre">
                <code>{UPDATED_PYTHON_CODE}</code>
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
