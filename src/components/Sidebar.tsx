import React from 'react';
import { 
  FileText, 
  Database, 
  Code, 
  BookOpen, 
  Monitor,
  ShieldCheck
} from 'lucide-react';
import { isStudioPreview } from '../utils/environment';

interface SidebarProps {
  activeTab: 'form' | 'bitacora' | 'code' | 'guide';
  setActiveTab: (tab: 'form' | 'bitacora' | 'code' | 'guide') => void;
  recordCount: number;
  onOpenOfficeModal: () => void;
  onOpenPrivacyModal: (tab?: 'privacy' | 'trusted') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, recordCount, onOpenOfficeModal, onOpenPrivacyModal }) => {
  return (
    <aside className="w-64 bg-[#dedede] border-r border-[#c8c8c8] flex flex-col justify-between shrink-0 select-none">
      <div className="p-4">
        {/* Institutional Coat of Arms & Header */}
        <div className="flex flex-col items-center text-center pt-2 pb-4">
          <div className="relative group">
            <div className="w-28 h-36 flex items-center justify-center p-1.5 transition-transform duration-200 group-hover:scale-105">
              <img 
                src="/assets/aistudio/Escudo_de_Armas_de_El_Tabo_00a1897e.svg" 
                alt="Escudo de Armas de El Tabo" 
                className="w-full h-full object-contain drop-shadow-md"
              />
            </div>
            <span className="absolute bottom-1 right-1 bg-blue-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow">
              DOM
            </span>
          </div>

          <h1 className="mt-3 text-lg font-black tracking-tight text-[#17375e] leading-snug">
            DOM DIGITALIZADOR
          </h1>
          <p className="text-[11px] font-bold text-[#2b6cb0] uppercase tracking-wide mt-0.5">
            I. Municipalidad de El Tabo
          </p>
          <p className="text-[10px] text-gray-600 font-medium">
            Dirección de Obras Municipales
          </p>
        </div>

        <div className="h-px bg-gray-300 w-full mb-4" />

        {/* Navigation Menu */}
        <nav className="space-y-1.5">
          <button
            onClick={() => setActiveTab('form')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'form'
                ? 'bg-[#3b8ed0] text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 shrink-0" />
              <span>Digitalizador</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              activeTab === 'form' ? 'bg-white/20 text-white' : 'bg-gray-300 text-gray-700'
            }`}>
              Principal
            </span>
          </button>

          <button
            onClick={() => setActiveTab('bitacora')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'bitacora'
                ? 'bg-[#3b8ed0] text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 shrink-0" />
              <span>Bitácora Excel</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              activeTab === 'bitacora' ? 'bg-white/20 text-white' : 'bg-gray-300 text-gray-700'
            }`}>
              {recordCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'code'
                ? 'bg-[#3b8ed0] text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Code className="w-4 h-4 shrink-0" />
              <span>Código Python</span>
            </div>
            <span className="bg-emerald-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
              Actualizado
            </span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'guide'
                ? 'bg-[#3b8ed0] text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Nomenclaturas</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Installation option: Visible ONLY in Preview, hidden when pasted directly into browser on office PCs */}
      {isStudioPreview() && (
        <div className="px-4 pb-3">
          <button
            onClick={onOpenOfficeModal}
            className="w-full flex items-center justify-center gap-2 bg-[#047857] hover:bg-[#065f46] text-white py-2.5 px-3 rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer"
            title="Ver enlace e instrucciones para instalar en los computadores de la oficina (Solo visible en preview)"
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span className="truncate">Instalar App en el PC</span>
          </button>
        </div>
      )}

      {/* Footer Info Box (Clean municipal status without download buttons) */}
      <div className="p-4 border-t border-[#c8c8c8] bg-[#d5d5d5]/60 text-xs text-gray-600">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Servidor DOM Activo
          </span>
          <span className="text-gray-500 font-mono text-[10px]">v2.1 ROL</span>
        </div>
        <p className="text-[10px] text-gray-500 mt-1">
          I. Municipalidad de El Tabo
        </p>
        <button
          type="button"
          onClick={() => onOpenPrivacyModal('privacy')}
          className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#17375e] hover:text-blue-700 hover:underline cursor-pointer"
        >
          <ShieldCheck className="w-3 h-3 text-emerald-700" />
          <span>Privacidad y Sitio Seguro</span>
        </button>
      </div>
    </aside>
  );
};
