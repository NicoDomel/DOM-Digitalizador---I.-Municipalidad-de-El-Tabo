import React, { useState } from 'react';
import { Search, X, Copy, Check, FileCheck, ExternalLink } from 'lucide-react';
import { BitacoraRecord } from '../types';

interface BitacoraModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: BitacoraRecord[];
}

export const BitacoraModal: React.FC<BitacoraModalProps> = ({
  isOpen,
  onClose,
  records,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedName, setCopiedName] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredRecords = records.filter(r => 
    r.nombreArchivoFinal.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.rol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.tramite.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.numExpediente.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopy = (name: string) => {
    navigator.clipboard.writeText(name);
    setCopiedName(name);
    setTimeout(() => setCopiedName(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#ebebeb] w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden border border-gray-300 flex flex-col max-h-[85vh] animate-scale-in">
        {/* Modal Header */}
        <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
              ?
            </div>
            <div>
              <h3 className="font-bold text-base text-[#17375e]">
                Expedientes ya Digitalizados
              </h3>
              <p className="text-xs text-gray-500">
                Columna: <strong className="text-gray-700">Nombre Archivo Final</strong> (MAESTRO_DIGITALIZACION_DOM.xlsx)
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por ROL, N° Expediente o nombre..."
              className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <span className="text-xs font-semibold text-gray-600 shrink-0">
            {filteredRecords.length} registros
          </span>
        </div>

        {/* List Content */}
        <div className="p-3 flex-1 overflow-y-auto space-y-2">
          {filteredRecords.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileCheck className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              <p className="text-xs font-semibold">No se encontraron expedientes con ese criterio.</p>
            </div>
          ) : (
            filteredRecords.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-lg p-2.5 border border-gray-200 hover:border-blue-300 hover:shadow-xs transition-all flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-mono text-xs font-bold text-[#17375e] truncate">
                      {r.nombreArchivoFinal}
                    </span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-semibold shrink-0">
                      ROL {r.rol}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-gray-500">
                    <span>{r.tramite}</span>
                    <span>•</span>
                    <span>Exp: {r.numExpediente} ({r.anoExp})</span>
                    <span>•</span>
                    <span>{r.fechaHora}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleCopy(r.nombreArchivoFinal)}
                  title="Copiar nombre de archivo"
                  className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-blue-700 hover:bg-blue-50 rounded border border-gray-200 hover:border-blue-200 transition-colors flex items-center gap-1 shrink-0"
                >
                  {copiedName === r.nombreArchivoFinal ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600 text-[11px]">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Copiar</span>
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-white border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#3b8ed0] hover:bg-[#36719f] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
