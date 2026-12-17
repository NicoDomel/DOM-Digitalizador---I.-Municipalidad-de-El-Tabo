import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Search, 
  Download, 
  Filter, 
  FileSpreadsheet, 
  FileText, 
  Check, 
  Copy, 
  ExternalLink, 
  HardDrive,
  RefreshCw,
  Loader2,
  AlertCircle,
  FileCheck2,
  FolderOpen,
  Calendar,
  UserCheck
} from 'lucide-react';
import { BitacoraRecord, DriveFolderInfo } from '../types';
import { fetchMasterSheetRecords } from '../utils/googleDrive';
import { getAccessToken, googleSignIn } from '../utils/googleAuth';

interface BitacoraViewProps {
  records: BitacoraRecord[];
  setRecords?: React.Dispatch<React.SetStateAction<BitacoraRecord[]>>;
  baseFolder: string;
  driveFolder?: DriveFolderInfo | null;
}

export const BitacoraView: React.FC<BitacoraViewProps> = ({ 
  records, 
  setRecords,
  baseFolder, 
  driveFolder 
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Loading state for reading Drive Excel
  const [isLoadingDriveExcel, setIsLoadingDriveExcel] = useState(false);
  const [driveSyncStatus, setDriveSyncStatus] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Automatically load records from Google Drive if driveFolder is present
  useEffect(() => {
    if (driveFolder?.id) {
      loadRecordsFromDrive();
    }
  }, [driveFolder?.id]);

  const loadRecordsFromDrive = async () => {
    if (!driveFolder?.id) return;
    
    setIsLoadingDriveExcel(true);
    setSyncError(null);
    try {
      let token = await getAccessToken();
      if (!token) {
        const authRes = await googleSignIn();
        token = authRes?.accessToken || null;
      }

      if (!token) {
        setSyncError('Inicia sesión con Google para leer el Excel maestro de la carpeta.');
        setIsLoadingDriveExcel(false);
        return;
      }

      const driveRecords = await fetchMasterSheetRecords(
        token,
        driveFolder.id,
        driveFolder.driveId
      );

      if (setRecords) {
        // Exclusively replace with records from this folder's Excel
        setRecords(driveRecords);
      }

      if (driveRecords.length > 0) {
        setDriveSyncStatus(`Sincronizado: ${driveRecords.length} expedientes leídos exclusivamente desde el Excel de [ ${driveFolder.name} ].`);
      } else {
        setDriveSyncStatus(`La planilla MAESTRO_DIGITALIZACION_DOM en [ ${driveFolder.name} ] no contiene registros aún.`);
      }
    } catch (err: unknown) {
      console.warn('Error al leer bitácora de Drive:', err);
      const { parseGoogleAuthError } = await import('../utils/authHelpers');
      const host = typeof window !== 'undefined' ? window.location.hostname : undefined;
      const parsed = parseGoogleAuthError(err, host);
      setSyncError(`${parsed.title}: ${parsed.message}`);
    } finally {
      setIsLoadingDriveExcel(false);
    }
  };

  // Local file input reader if user wants to import an existing .xlsx
  const handleLocalExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const XLSX = await import('xlsx');
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetTarget = workbook.SheetNames.find(s => s.toLowerCase().includes('bitacora')) || workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetTarget];
        
        if (sheet) {
          const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          const newRecs: BitacoraRecord[] = [];
          
          rawRows.slice(1).forEach((row, idx) => {
            if (!row || !row[0]) return;
            newRecs.push({
              id: `local-file-${idx}-${Date.now()}`,
              fechaHora: String(row[0] || ''),
              usuarioPc: String(row[1] || ''),
              tipoRol: String(row[2] || 'ROL'),
              rol: String(row[3] || ''),
              direccionLocalidad: String(row[4] || ''),
              numExpediente: String(row[5] || ''),
              anoExp: String(row[6] || ''),
              categoria: String(row[7] || ''),
              tramite: String(row[8] || ''),
              nombreArchivoFinal: String(row[9] || ''),
              driveLink: String(row[10] || ''),
            });
          });

          if (setRecords && newRecs.length > 0) {
            setRecords(newRecs);
            setDriveSyncStatus(`Cargados exitosamente ${newRecs.length} registros desde el Excel seleccionado.`);
          }
        }
      } catch (err) {
        setSyncError('No se pudo procesar el archivo Excel seleccionado.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const categories = Array.from(new Set(records.map(r => r.categoria)));

  const filtered = records.filter(r => {
    const matchesSearch = 
      r.nombreArchivoFinal.toLowerCase().includes(search.toLowerCase()) ||
      r.rol.toLowerCase().includes(search.toLowerCase()) ||
      r.numExpediente.toLowerCase().includes(search.toLowerCase()) ||
      r.direccionLocalidad.toLowerCase().includes(search.toLowerCase()) ||
      r.tramite.toLowerCase().includes(search.toLowerCase()) ||
      r.usuarioPc.toLowerCase().includes(search.toLowerCase());

    const matchesCat = selectedCategory === 'ALL' || r.categoria === selectedCategory;

    return matchesSearch && matchesCat;
  });

  const exportCSV = () => {
    const headers = [
      "Fecha Hora",
      "Usuario Digitalizador",
      "Tipo Rol",
      "Rol",
      "Direccion_Localidad",
      "N Expediente",
      "Año Exp",
      "Categoria",
      "Tramite",
      "Nombre Archivo Final",
      "Enlace Google Drive"
    ];

    const rows = filtered.map(r => [
      `"${r.fechaHora}"`,
      `"${r.usuarioPc}"`,
      `"${r.tipoRol}"`,
      `"${r.rol}"`,
      `"${r.direccionLocalidad}"`,
      `"${r.numExpediente}"`,
      `"${r.anoExp}"`,
      `"${r.categoria}"`,
      `"${r.tramite}"`,
      `"${r.nombreArchivoFinal}"`,
      `"${r.driveLink || ''}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MAESTRO_DIGITALIZACION_DOM_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyFileName = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner / Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-gray-200/90 shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase">Expedientes Registrados</p>
          <p className="text-2xl font-black text-[#17375e] mt-1">{records.length}</p>
          <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">En Bitácora Oficial DOM</p>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-gray-200/90 shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase">Carpeta en Google Drive</p>
          <p className="text-sm font-black text-blue-700 mt-1 truncate" title={driveFolder?.name || 'Google Drive'}>
            {driveFolder ? (driveFolder.isSharedDrive ? `[Unidad] ${driveFolder.name}` : driveFolder.name) : 'No seleccionada'}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">Soporta Unidades Compartidas</p>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-gray-200/90 shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase">Archivo Maestro</p>
          <p className="text-xs font-mono font-bold text-gray-800 truncate mt-1">
            MAESTRO_DIGITALIZACION_DOM
          </p>
          <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
            Lectura y enlaces en vivo
          </p>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-gray-200/90 shadow-xs flex flex-col justify-between">
          <p className="text-[11px] font-bold text-gray-500 uppercase">Sincronización</p>
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={loadRecordsFromDrive}
              disabled={isLoadingDriveExcel || !driveFolder}
              className="flex-1 flex items-center justify-center gap-1.5 bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-bold py-1.5 px-3 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDriveExcel ? 'animate-spin' : ''}`} />
              <span>{isLoadingDriveExcel ? 'Leyendo...' : 'Leer Excel Drive'}</span>
            </button>
            
            <button
              onClick={exportCSV}
              title="Descargar copia CSV"
              className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded border border-gray-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Sync Feedback Alert */}
      {driveSyncStatus && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{driveSyncStatus}</span>
          </div>
          <button onClick={() => setDriveSyncStatus(null)} className="text-blue-500 hover:text-blue-700 text-xs">
            ✕
          </button>
        </div>
      )}

      {syncError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{syncError}</span>
          </div>
          <button onClick={() => setSyncError(null)} className="text-amber-500 hover:text-amber-700 text-xs">
            ✕
          </button>
        </div>
      )}

      {/* Main Table Container */}
      <div className="bg-white rounded-lg border border-gray-200/90 shadow-xs overflow-hidden">
        {/* Filter bar */}
        <div className="p-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por ROL, Nº Expediente, Dirección, Trámite..."
                className="w-full bg-white border border-gray-300 rounded px-3 py-1.5 pl-9 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">Todas las Categorías</option>
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-[11px] text-gray-600 hover:text-[#17375e] cursor-pointer inline-flex items-center gap-1 bg-white border border-gray-300 px-2.5 py-1 rounded">
              <FolderOpen className="w-3 h-3 text-amber-500" />
              <span>Importar Excel (.xlsx)</span>
              <input 
                type="file" 
                accept=".xlsx,.xls" 
                onChange={handleLocalExcelUpload} 
                className="hidden" 
              />
            </label>

            <span className="text-xs font-semibold text-gray-600">
              Mostrando {filtered.length} de {records.length} registros
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-100/80 text-gray-700 font-bold border-b border-gray-200 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Fecha Hora</th>
                <th className="py-2.5 px-3">Usuario</th>
                <th className="py-2.5 px-3">Tipo</th>
                <th className="py-2.5 px-3">ROL</th>
                <th className="py-2.5 px-3">Dirección / Localidad</th>
                <th className="py-2.5 px-3">N° Exp / Año</th>
                <th className="py-2.5 px-3">Categoría y Trámite</th>
                <th className="py-2.5 px-3">Archivo Final</th>
                <th className="py-2.5 px-3 text-center">Expediente Escaneado</th>
                <th className="py-2.5 px-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-400">
                    <Database className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    {driveFolder ? (
                      <div>
                        <span className="font-semibold text-gray-700 block text-sm">
                          Esta carpeta no tiene expedientes registrados aún
                        </span>
                        <span className="text-xs text-gray-500 block mt-1">
                          Mostrando exclusivamente el contenido de MAESTRO_DIGITALIZACION_DOM en <strong className="text-gray-700">[{driveFolder.name}]</strong>.
                        </span>
                        <div className="mt-3">
                          <button
                            onClick={loadRecordsFromDrive}
                            disabled={isLoadingDriveExcel}
                            className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDriveExcel ? 'animate-spin' : ''}`} />
                            <span>Verificar y leer Excel de esta carpeta</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <span className="font-semibold text-gray-700 block text-sm">
                          No hay carpeta seleccionada
                        </span>
                        <span className="text-xs text-gray-500 block mt-1">
                          Selecciona una carpeta raíz en el Digitalizador para leer exclusivamente su archivo Excel maestro.
                        </span>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-gray-600 whitespace-nowrap">
                      {r.fechaHora}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-gray-900 whitespace-nowrap">
                      {r.usuarioPc}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                        {r.tipoRol}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-gray-900 whitespace-nowrap">
                      {r.rol}
                    </td>
                    <td className="py-2.5 px-3 max-w-[180px] truncate" title={r.direccionLocalidad}>
                      {r.direccionLocalidad}
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {r.numExpediente} <span className="text-gray-400">({r.anoExp})</span>
                    </td>
                    <td className="py-2.5 px-3 max-w-[200px]">
                      <div className="font-semibold text-gray-900 truncate" title={r.tramite}>
                        {r.tramite}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate" title={r.categoria}>
                        {r.categoria}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#17375e] max-w-[240px] truncate" title={r.nombreArchivoFinal}>
                      {r.nombreArchivoFinal}
                    </td>
                    
                    {/* Direct clickable link to the scanned file */}
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {r.driveLink ? (
                        <a
                          href={r.driveLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow-2xs transition-colors"
                          title="Abrir el documento PDF escaneado en Google Drive"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Ver Escaneado</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-gray-400 italic">
                          Sin enlace nube
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => copyFileName(r.id, r.nombreArchivoFinal)}
                        className="px-2 py-1 text-[11px] font-semibold text-gray-600 hover:text-blue-700 hover:bg-blue-100 rounded border border-gray-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        title="Copiar nombre de archivo"
                      >
                        {copiedId === r.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
