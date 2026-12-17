import React from 'react';
import { 
  AlertTriangle, 
  HardDrive, 
  FileText, 
  Table, 
  FolderTree, 
  Check, 
  X,
  FileCheck2
} from 'lucide-react';
import { DriveFolderInfo } from '../types';

interface DriveConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  fileName: string;
  driveFolder: DriveFolderInfo | null;
  rol: string;
  categoria: string;
  tramite: string;
  filesCount: number;
}

export const DriveConfirmationModal: React.FC<DriveConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  fileName,
  driveFolder,
  rol,
  categoria,
  tramite,
  filesCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-[#17375e] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-600/40 rounded-lg">
              <FileCheck2 className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                Confirmar Emisión de Expediente en Google Drive
              </h3>
              <p className="text-[11px] text-blue-200">
                Se procesará y subirá el expediente a la unidad compartida seleccionada
              </p>
            </div>
          </div>
          <button onClick={onClose} disabled={isLoading} className="text-blue-200 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 text-xs text-gray-700">
          <div className="bg-blue-50/80 border border-blue-200 rounded-lg p-3 space-y-2">
            <span className="text-[11px] font-bold text-[#17375e] uppercase tracking-wider block">
              Operaciones a realizar en Google Drive:
            </span>
            
            <div className="flex items-start gap-2 text-gray-800">
              <FileText className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Unir {filesCount} documento(s) en PDF único:</span>
                <p className="font-mono text-[11px] font-bold text-[#17375e] break-all">
                  {fileName}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 text-gray-800">
              <FolderTree className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Crear estructura de subcarpetas en Drive:</span>
                <p className="font-mono text-[11px] text-gray-700">
                  {driveFolder ? driveFolder.name : 'Carpeta Raíz'} / 1_ROL / {rol} / {categoria} / {tramite} /
                </p>
                {driveFolder?.isSharedDrive && (
                  <span className="text-[10px] text-blue-700 bg-blue-100 px-1.5 py-0.2 rounded font-semibold inline-block mt-0.5">
                    Unidad Compartida: {driveFolder.driveName}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 text-gray-800">
              <Table className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Actualizar Bitácora Digital en Google Sheets / Excel:</span>
                <p className="text-[11px] text-gray-600">
                  Se anexará una nueva fila en el libro <code className="font-mono font-bold text-gray-800">MAESTRO_DIGITALIZACION_DOM</code> con los metadatos y el enlace directo al archivo en Drive.
                </p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-500 italic">
            ¿Confirmas la creación del expediente y la actualización de la bitácora con estos datos?
          </p>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-5 py-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-[#17375e] hover:bg-[#1f4a7d] active:bg-[#122b49] text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Procesando en Google Drive...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Confirmar y Guardar en Drive</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
