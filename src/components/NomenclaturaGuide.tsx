import React, { useState } from 'react';
import { BookOpen, Search, FolderTree, FileText, CheckCircle2 } from 'lucide-react';
import { ABREV_MAP, TRAMITES_HIERARCHY } from '../constants';

export const NomenclaturaGuide: React.FC = () => {
  const [search, setSearch] = useState('');

  const entries = Object.entries(ABREV_MAP).filter(([tramite, abrev]) => 
    tramite.toLowerCase().includes(search.toLowerCase()) ||
    abrev.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Structural Standard Explanation Card */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-xs p-4">
        <div className="flex items-center gap-2 mb-2">
          <FolderTree className="w-4 h-4 text-[#17375e]" />
          <h3 className="font-bold text-sm text-[#17375e]">
            Estructura y Regla de Nomenclatura Oficial DOM El Tabo
          </h3>
        </div>
        <p className="text-xs text-gray-600 mb-3">
          El sistema organiza los archivos automáticamente en base a ROL como identificador territorial predeterminado:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
          <div className="bg-gray-50 border border-gray-200 rounded p-3">
            <span className="font-bold text-blue-800 block text-[11px] mb-1 font-sans">
              1. Estructura de Directorios (Predeterminado ROL):
            </span>
            <code className="text-gray-800">
              [Carpeta_Raíz] /<br />
              &nbsp;└── <span className="text-blue-700 font-bold">1_ROL</span> /<br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── [N° ROL] /<br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── [CATEGORIA] /<br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── [TRAMITE] /<br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── [ARCHIVO.pdf]
            </code>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded p-3">
            <span className="font-bold text-blue-800 block text-[11px] mb-1 font-sans">
              2. Formato del Nombre de Archivo:
            </span>
            <code className="text-[#17375e] font-bold block mb-1">
              [SIGLA]_[N°EXP]_[ROL]_[AÑO]_[DIRECCION].pdf
            </code>
            <p className="font-sans text-[11px] text-gray-600 font-normal mt-2">
              Ejemplo: <span className="font-mono font-bold text-emerald-700">ON_16122_123-45_2026_AV-LAS-CRUCES-123.pdf</span>
            </p>
          </div>
        </div>
      </div>

      {/* Abbreviations Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#17375e]" />
            <h4 className="font-bold text-xs text-[#111111]">
              Tabla de Siglas y Abreviaciones Registradas (ABREV_MAP)
            </h4>
          </div>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar trámite o sigla..."
              className="w-full bg-white border border-gray-300 rounded pl-8 pr-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-100/80 text-gray-700 font-bold border-b border-gray-200 uppercase text-[10px]">
              <tr>
                <th className="py-2 px-4">Sigla</th>
                <th className="py-2 px-4">Nombre Exacto del Trámite</th>
                <th className="py-2 px-4">Ejemplo Nombre Archivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {entries.map(([tramite, abrev]) => (
                <tr key={tramite} className="hover:bg-blue-50/50">
                  <td className="py-2 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                    <span className="bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      {abrev}
                    </span>
                  </td>
                  <td className="py-2 px-4 font-medium text-gray-900">
                    {tramite}
                  </td>
                  <td className="py-2 px-4 font-mono text-[11px] text-gray-600">
                    {abrev}_12345_123-45_2026_DIRECCION.pdf
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
