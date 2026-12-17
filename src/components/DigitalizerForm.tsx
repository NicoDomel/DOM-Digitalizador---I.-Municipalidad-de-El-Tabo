import React, { useState, useId, lazy, Suspense } from 'react';
import { 
  Folder, 
  User, 
  MapPin, 
  HelpCircle, 
  Upload, 
  FileText, 
  Layers, 
  CheckCircle2, 
  AlertCircle,
  FileCode,
  ArrowRight,
  X,
  Sparkles,
  HardDrive,
  Users,
  ExternalLink,
  Download,
  Check,
  Image as ImageIcon,
  RefreshCw,
  Clock
} from 'lucide-react';
import { TRAMITES_HIERARCHY, USUARIOS_RESPONSABLES, getAbrev, cleanName } from '../constants';
import { BitacoraRecord, FileItem, DriveFolderInfo } from '../types';
import { getFolderRemainingMinutes } from '../utils/folderPersistence';

const GoogleDrivePickerModal = lazy(() =>
  import('./GoogleDrivePickerModal').then((m) => ({ default: m.GoogleDrivePickerModal }))
);
const DriveConfirmationModal = lazy(() =>
  import('./DriveConfirmationModal').then((m) => ({ default: m.DriveConfirmationModal }))
);

interface DigitalizerFormProps {
  onEmitExpediente: (record: BitacoraRecord) => void;
  onOpenHelpModal: () => void;
  baseFolder: string;
  setBaseFolder: (folder: string) => void;
  usuario: string;
  setUsuario: (user: string) => void;
  driveFolder: DriveFolderInfo | null;
  setDriveFolder: (folder: DriveFolderInfo | null) => void;
}

export const DigitalizerForm: React.FC<DigitalizerFormProps> = ({
  onEmitExpediente,
  onOpenHelpModal,
  baseFolder,
  setBaseFolder,
  usuario,
  setUsuario,
  driveFolder,
  setDriveFolder,
}) => {
  const [rol, setRol] = useState('');
  const [direccion, setDireccion] = useState('');
  const [numExpediente, setNumExpediente] = useState('');
  const [anoExp, setAnoExp] = useState(new Date().getFullYear().toString());
  const [categoria, setCategoria] = useState('');
  const [tramite, setTramite] = useState('');
  
  // Storage mode: 'drive' or 'local'
  const [storageMode, setStorageMode] = useState<'drive' | 'local'>('drive');
  
  // File attachments state (with rawFile)
  const [docFiles, setDocFiles] = useState<FileItem[]>([]);
  const [planoFiles, setPlanoFiles] = useState<FileItem[]>([]);
  
  // Modals state
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  
  // Processing status
  const [isProcessing, setIsProcessing] = useState(false);
  const [successFeedback, setSuccessFeedback] = useState<{
    show: boolean;
    fileName: string;
    folderPath: string;
    driveLink?: string;
    folderDriveLink?: string;
    sheetLink?: string;
    isDrive: boolean;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // File input IDs
  const docInputId = useId();
  const planoInputId = useId();

  // Handle Category change to reset Tramite
  const handleCategoriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setCategoria(val);
    setTramite('');
  };

  // Document file selection
  const handleDocFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files: FileItem[] = Array.from(e.target.files).map((f, idx) => ({
        id: `doc-${Date.now()}-${idx}`,
        name: f.name,
        size: f.size,
        type: f.type || 'application/pdf',
        category: 'DOC' as const,
        rawFile: f,
      }));
      setDocFiles(prev => [...prev, ...files]);
    }
  };

  // Plano file selection
  const handlePlanoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files: FileItem[] = Array.from(e.target.files).map((f, idx) => ({
        id: `plano-${Date.now()}-${idx}`,
        name: f.name,
        size: f.size,
        type: f.type || 'application/pdf',
        category: 'PLANO' as const,
        rawFile: f,
      }));
      setPlanoFiles(prev => [...prev, ...files]);
    }
  };

  const removeDocFile = (id: string) => {
    setDocFiles(prev => prev.filter(f => f.id !== id));
  };

  const removePlanoFile = (id: string) => {
    setPlanoFiles(prev => prev.filter(f => f.id !== id));
  };

  // Calculate live preview name
  const abrev = tramite ? getAbrev(tramite) : 'SIGLA';
  const cleanRol = rol.trim() ? cleanName(rol.trim()) : 'ROL';
  const cleanExp = numExpediente.trim() ? cleanName(numExpediente.trim()) : 'EXPEDIENTE';
  const cleanAno = anoExp.trim() ? cleanName(anoExp.trim()) : new Date().getFullYear().toString();
  const cleanDir = direccion.trim() ? cleanName(direccion.trim()) : 'DIRECCION';
  const cleanCat = categoria ? cleanName(categoria) : '<CATEGORIA>';
  const cleanTra = tramite ? cleanName(tramite) : '<TRAMITE>';

  const previewFileName = `${abrev}_${cleanExp}_${cleanRol}_${cleanAno}_${cleanDir}.pdf`;
  
  const rootDisplayName = driveFolder 
    ? (driveFolder.isSharedDrive ? `[Unidad: ${driveFolder.driveName}] / ${driveFolder.name}` : `[Mi Unidad] / ${driveFolder.name}`)
    : baseFolder;

  const previewFolderPath = `${rootDisplayName}/1_ROL/${cleanRol}/${cleanCat}/${cleanTra}/`;

  // Start submission
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!rol.trim()) {
      setErrorMessage('Debe ingresar el N° de ROL.');
      return;
    }
    if (!categoria || !tramite) {
      setErrorMessage('Debe seleccionar la Categoría y el Trámite.');
      return;
    }
    if (!usuario.trim()) {
      setErrorMessage('Debe indicar el Usuario Responsable.');
      return;
    }

    if (storageMode === 'drive' && !driveFolder) {
      setIsDrivePickerOpen(true);
      return;
    }

    if (storageMode === 'drive') {
      // Open explicit user confirmation modal per Workspace Integration security rules
      setIsConfirmModalOpen(true);
    } else {
      processSubmission();
    }
  };

  // Process and perform actual operations (PDF merge, Drive upload, and Master Sheet sync)
  const processSubmission = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const finalExp = numExpediente.trim() ? cleanName(numExpediente.trim()) : 'S-N';
      const finalDir = direccion.trim() ? cleanName(direccion.trim()) : 'SIN-DIRECCION';
      const finalName = `${abrev}_${finalExp}_${cleanRol}_${cleanAno}_${finalDir}.pdf`;

      const now = new Date();
      const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      // 1. Merge PDFs using pdf-lib (loaded dynamically on demand)
      const { mergeExpedientePdfs } = await import('../utils/pdfMerger');
      const allFiles = [...docFiles, ...planoFiles];
      const mergedPdfBytes = await mergeExpedientePdfs(allFiles, {
        rol: cleanRol,
        direccion: direccion.trim().toUpperCase() || 'SIN ESPECIFICAR',
        numExpediente: numExpediente.trim() || 'S/N',
        anoExp: anoExp.trim() || String(now.getFullYear()),
        categoria: categoria,
        tramite: tramite,
        usuario: usuario.trim(),
        nombreArchivoFinal: finalName,
      });

      let driveLink: string | undefined;
      let folderDriveLink: string | undefined;
      let sheetLink: string | undefined;

      // 2. If in Google Drive mode, upload to Drive and sync Master Sheet
      if (storageMode === 'drive' && driveFolder) {
        const [{ getAccessToken, googleSignIn }, { ensureDOMDriveHierarchy, uploadPdfToDrive, appendToMasterSheet }] =
          await Promise.all([
            import('../utils/googleAuth'),
            import('../utils/googleDrive'),
          ]);

        let token = await getAccessToken();
        if (!token) {
          const authRes = await googleSignIn();
          token = authRes?.accessToken || null;
        }

        if (!token) {
          throw new Error('No se pudo autenticar con Google. Por favor intenta iniciar sesión nuevamente.');
        }

        // Create or find folder hierarchy: 1_ROL / <ROL> / <CATEGORIA> / <TRAMITE>
        const hierarchy = await ensureDOMDriveHierarchy(
          token,
          driveFolder.id,
          cleanRol,
          cleanCat,
          cleanTra,
          driveFolder.driveId
        );

        folderDriveLink = hierarchy.webViewLink || `https://drive.google.com/drive/folders/${hierarchy.tramiteFolderId}`;

        // Upload unified PDF into tramite folder
        const uploadRes = await uploadPdfToDrive(
          token,
          hierarchy.tramiteFolderId,
          finalName,
          mergedPdfBytes
        );

        driveLink = uploadRes.webViewLink;

        // Create or append to MAESTRO_DIGITALIZACION_DOM Google Sheet in root Drive folder
        const tempRecord: BitacoraRecord = {
          id: `rec-${Date.now()}`,
          fechaHora: timestamp,
          usuarioPc: usuario.trim(),
          tipoRol: 'ROL',
          rol: cleanRol,
          direccionLocalidad: direccion.trim().toUpperCase() || 'SIN ESPECIFICAR',
          numExpediente: numExpediente.trim() || 'S/N',
          anoExp: anoExp.trim() || String(now.getFullYear()),
          categoria: categoria,
          tramite: tramite,
          nombreArchivoFinal: finalName,
          driveLink: driveLink,
          folderDriveLink: folderDriveLink,
        };

        const sheetResult = await appendToMasterSheet(
          token,
          driveFolder.id,
          tempRecord,
          driveLink,
          driveFolder.driveId
        );

        sheetLink = sheetResult.sheetUrl;
      }

      // Also allow browser download of merged PDF for PC safety/backup
      const blob = new Blob([mergedPdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const downloadUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = finalName;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      URL.revokeObjectURL(downloadUrl);

      // Create new Bitacora record
      const newRecord: BitacoraRecord = {
        id: `rec-${Date.now()}`,
        fechaHora: timestamp,
        usuarioPc: usuario.trim(),
        tipoRol: 'ROL',
        rol: cleanRol,
        direccionLocalidad: direccion.trim().toUpperCase() || 'SIN ESPECIFICAR',
        numExpediente: numExpediente.trim() || 'S/N',
        anoExp: anoExp.trim() || String(now.getFullYear()),
        categoria: categoria,
        tramite: tramite,
        nombreArchivoFinal: finalName,
        driveLink: driveLink,
        folderDriveLink: folderDriveLink,
      };

      onEmitExpediente(newRecord);

      setSuccessFeedback({
        show: true,
        fileName: finalName,
        folderPath: previewFolderPath,
        driveLink: driveLink,
        folderDriveLink: folderDriveLink,
        sheetLink: sheetLink,
        isDrive: storageMode === 'drive',
      });

      // Clear fields for next entry
      setRol('');
      setDireccion('');
      setNumExpediente('');
      setDocFiles([]);
      setPlanoFiles([]);
      setIsConfirmModalOpen(false);
    } catch (err: unknown) {
      console.error('Error al emitir expediente:', err);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code.startsWith('auth/')) {
        const { parseGoogleAuthError } = await import('../utils/authHelpers');
        const host = typeof window !== 'undefined' ? window.location.hostname : undefined;
        const parsed = parseGoogleAuthError(err, host);
        setErrorMessage(`${parsed.title}: ${parsed.message}`);
      } else {
        const msg = err instanceof Error ? err.message : 'Error durante el procesamiento del expediente';
        setErrorMessage(msg);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Success Notification Alert */}
      {successFeedback && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-5 shadow-sm animate-fade-in flex items-start justify-between">
          <div className="flex items-start gap-3.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mt-0.5 shrink-0" />
            <div className="space-y-1.5">
              <h4 className="font-bold text-emerald-950 text-sm flex items-center gap-2">
                <span>¡Expediente Digital Emitido y Guardado con Éxito!</span>
                {successFeedback.isDrive && (
                  <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                    Google Drive Sincronizado
                  </span>
                )}
              </h4>
              <p className="text-xs text-emerald-900">
                PDF Unificado: <span className="font-mono font-bold text-emerald-950">{successFeedback.fileName}</span> (descargado automáticamente).
              </p>
              <p className="text-xs text-emerald-800 font-mono">
                Ruta: {successFeedback.folderPath}
              </p>

              {successFeedback.isDrive && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {successFeedback.driveLink && (
                    <a
                      href={successFeedback.driveLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir PDF en Google Drive</span>
                    </a>
                  )}

                  {successFeedback.folderDriveLink && (
                    <a
                      href={successFeedback.folderDriveLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-100 text-[#17375e] text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-300 transition-colors"
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-500" />
                      <span>Ver Carpeta en Drive</span>
                    </a>
                  )}

                  {successFeedback.sheetLink && (
                    <a
                      href={successFeedback.sheetLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir Bitácora Excel en Google Sheets</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
          <button 
            onClick={() => setSuccessFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-3 text-sm text-red-800 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* CARD 1: Servidor / Google Drive y Usuario */}
        <div className="bg-white rounded-lg border border-gray-200/90 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-[#17375e]" />
              <h3 className="font-bold text-sm text-[#111111]">1. Servidor y Carpeta Raíz</h3>
            </div>

            {/* Toggle between Google Drive & Local Server */}
            <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setStorageMode('drive')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  storageMode === 'drive'
                    ? 'bg-[#17375e] text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5 text-blue-300" />
                <span>Google Drive (Nube)</span>
              </button>
              <button
                type="button"
                onClick={() => setStorageMode('local')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  storageMode === 'local'
                    ? 'bg-[#17375e] text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-amber-500" />
                <span>Ruta Local PC (Z:)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            {/* Carpeta Raíz Selector */}
            <div className="flex items-center gap-3 min-w-0">
              {storageMode === 'drive' ? (
                <button
                  type="button"
                  onClick={() => setIsDrivePickerOpen(true)}
                  className="bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors shadow-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5 text-blue-300" />
                  <span>{driveFolder ? 'Cambiar Carpeta en Drive' : 'Seleccionar en Google Drive'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const simulated = prompt(
                      'Ingrese la ruta de la Carpeta Raíz del Servidor DOM (Local):', 
                      baseFolder
                    );
                    if (simulated) setBaseFolder(simulated.trim());
                  }}
                  className="bg-[#3b8ed0] hover:bg-[#36719f] text-white text-xs font-semibold px-3 py-2 rounded transition-colors shadow-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>Seleccionar Carpeta Raíz</span>
                </button>
              )}
              
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-gray-500 font-medium leading-none">
                  {storageMode === 'drive' ? 'Carpeta destino en Google Drive:' : 'Ruta destino servidor local:'}
                </p>
                <p 
                  className="text-xs font-mono font-bold text-emerald-800 truncate mt-1" 
                  title={storageMode === 'drive' ? (driveFolder ? driveFolder.name : 'Haz clic para seleccionar') : baseFolder}
                >
                  {storageMode === 'drive'
                    ? (driveFolder 
                        ? (driveFolder.isSharedDrive ? `[Unidad: ${driveFolder.driveName}] / ${driveFolder.name}` : `[Mi Unidad] / ${driveFolder.name}`)
                        : '⚠️ Selecciona carpeta en Drive')
                    : (baseFolder || 'Sin asignar')}
                </p>
              </div>
            </div>

            {/* Usuario Responsable Dropdown */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-700 shrink-0 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>Usuario Responsable:</span>
              </label>
              <div className="relative flex-1">
                <select
                  value={usuario}
                  onChange={e => setUsuario(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-900 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  {USUARIOS_RESPONSABLES.map(u => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ROW: CARD 2 and CARD 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* CARD 2: Identificación Territorial (ROL PREDETERMINADO - SIN RADIOS) */}
          <div className="lg:col-span-7 bg-white rounded-lg border border-gray-200/90 shadow-xs p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-4 h-4 text-[#17375e]" />
                <h3 className="font-bold text-sm text-[#111111]">2. Identificación Territorial</h3>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Número de ROL <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={rol}
                    onChange={e => setRol(e.target.value)}
                    placeholder="N° de ROL (Ej: 123-45)"
                    className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-xs text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Dirección o Localidad
                  </label>
                  <input
                    type="text"
                    value={direccion}
                    onChange={e => setDireccion(e.target.value)}
                    placeholder="Dirección o Localidad (Ej: Av. Las Cruces 450)"
                    className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-xs text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CARD 3: Clasificación del Trámite */}
          <div className="lg:col-span-5 bg-white rounded-lg border border-gray-200/90 shadow-xs p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-[#17375e]" />
                <h3 className="font-bold text-sm text-[#111111]">3. Clasificación del Trámite</h3>
              </div>

              {/* Expediente number, year and ? help button */}
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="text"
                  value={numExpediente}
                  onChange={e => setNumExpediente(e.target.value)}
                  placeholder="N° Expediente"
                  className="w-32 bg-white border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
                />
                <input
                  type="text"
                  value={anoExp}
                  onChange={e => setAnoExp(e.target.value)}
                  placeholder="Año"
                  className="w-20 bg-white border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-900 text-center focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
                />
                <button
                  type="button"
                  onClick={onOpenHelpModal}
                  title="Ver expedientes ya digitalizados en la bitácora"
                  className="w-8 h-8 rounded-full bg-[#3b8ed0] hover:bg-[#36719f] text-white flex items-center justify-center font-bold text-sm shadow-xs transition-colors shrink-0"
                >
                  ?
                </button>
              </div>

              {/* Cascading dropdowns matching Python UI style */}
              <div className="space-y-2.5">
                <div>
                  <select
                    value={categoria}
                    onChange={handleCategoriaChange}
                    className="w-full bg-[#3b8ed0] text-white text-xs font-semibold py-2 px-3 rounded border border-[#3b8ed0] focus:outline-none cursor-pointer shadow-xs"
                    required
                  >
                    <option value="" className="bg-white text-gray-900">
                      Seleccionar Categoría
                    </option>
                    {Object.keys(TRAMITES_HIERARCHY).map(cat => (
                      <option key={cat} value={cat} className="bg-white text-gray-900">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={tramite}
                    onChange={e => setTramite(e.target.value)}
                    disabled={!categoria}
                    className="w-full bg-[#3b8ed0] text-white text-xs font-semibold py-2 px-3 rounded border border-[#3b8ed0] focus:outline-none cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                  >
                    <option value="" className="bg-white text-gray-900">
                      {categoria ? 'Seleccionar Trámite' : 'Primero seleccione categoría'}
                    </option>
                    {categoria &&
                      TRAMITES_HIERARCHY[categoria]?.map(tra => (
                        <option key={tra} value={tra} className="bg-white text-gray-900">
                          {tra}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {tramite && (
              <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                <span>Sigla estándar:</span>
                <span className="font-mono text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded">
                  {abrev}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* CARD 4: Carga de Documentos */}
        <div className="bg-white rounded-lg border border-gray-200/90 shadow-xs p-4">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#17375e]" />
              <h3 className="font-bold text-sm text-[#111111]">4. Carga de Documentos (Se Unirán en un Solo PDF)</h3>
            </div>
            <span className="text-[11px] text-gray-500">
              Total cargados: <strong className="text-gray-800">{docFiles.length + planoFiles.length}</strong>
            </span>
          </div>
          
          <p className="text-[11px] italic text-gray-500 mb-3 flex items-center gap-1">
            <span>💡 Tip: La app unirá automáticamente todos los oficios y planos en un único PDF con carátula oficial y nomenclatura municipal.</span>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cargar Oficios / Solicitudes */}
            <div className="bg-gray-50/70 border border-dashed border-gray-300 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <input
                  id={docInputId}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,image/png,image/jpeg,application/pdf"
                  onChange={handleDocFiles}
                  className="hidden"
                />
                <label
                  htmlFor={docInputId}
                  className="inline-flex items-center gap-2 bg-[#2fa84f] hover:bg-[#238a3d] text-white text-xs font-semibold px-3 py-2 rounded cursor-pointer transition-colors shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Cargar Oficios/Solicitudes (PDF, JPG, PNG)</span>
                </label>
                <span className="text-xs font-semibold text-gray-700">
                  {docFiles.length} seleccionados
                </span>
              </div>

              {/* Doc file chips */}
              {docFiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-h-24 overflow-y-auto pr-1">
                  {docFiles.map(f => {
                    const isImg = f.type.includes('image') || /\.(png|jpe?g)$/i.test(f.name);
                    return (
                      <span 
                        key={f.id}
                        className="inline-flex items-center gap-1 bg-white border border-gray-200 text-[10px] text-gray-700 px-2 py-0.5 rounded shadow-2xs"
                      >
                        {isImg ? (
                          <ImageIcon className="w-2.5 h-2.5 text-blue-600" />
                        ) : (
                          <FileText className="w-2.5 h-2.5 text-emerald-600" />
                        )}
                        <span className="truncate max-w-[120px]">{f.name}</span>
                        <button 
                          type="button"
                          onClick={() => removeDocFile(f.id)}
                          className="text-gray-400 hover:text-red-600 ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cargar Planos */}
            <div className="bg-gray-50/70 border border-dashed border-gray-300 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <input
                  id={planoInputId}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,image/png,image/jpeg,application/pdf"
                  onChange={handlePlanoFiles}
                  className="hidden"
                />
                <label
                  htmlFor={planoInputId}
                  className="inline-flex items-center gap-2 bg-[#2fa84f] hover:bg-[#238a3d] text-white text-xs font-semibold px-3 py-2 rounded cursor-pointer transition-colors shadow-xs"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Cargar Planos (PDF, JPG, PNG)</span>
                </label>
                <span className="text-xs font-semibold text-gray-700">
                  {planoFiles.length} seleccionados
                </span>
              </div>

              {/* Plano file chips */}
              {planoFiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-h-24 overflow-y-auto pr-1">
                  {planoFiles.map(f => {
                    const isImg = f.type.includes('image') || /\.(png|jpe?g)$/i.test(f.name);
                    return (
                      <span 
                        key={f.id}
                        className="inline-flex items-center gap-1 bg-white border border-gray-200 text-[10px] text-gray-700 px-2 py-0.5 rounded shadow-2xs"
                      >
                        {isImg ? (
                          <ImageIcon className="w-2.5 h-2.5 text-indigo-600" />
                        ) : (
                          <Layers className="w-2.5 h-2.5 text-blue-600" />
                        )}
                        <span className="truncate max-w-[120px]">{f.name}</span>
                        <button 
                          type="button"
                          onClick={() => removePlanoFile(f.id)}
                          className="text-gray-400 hover:text-red-600 ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Real-time Preview Card */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50/60 border border-blue-200 rounded-lg p-3.5 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#17375e] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Vista Previa de Nomenclatura Estándar (Generada en Vivo):
            </span>
            <span className="text-[10px] font-medium text-blue-800 bg-blue-100/70 px-2 py-0.5 rounded">
              Formato Oficial DOM
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 shrink-0">PDF Unificado:</span>
              <span className="font-mono text-xs font-bold text-[#17375e] bg-white px-2 py-0.5 rounded border border-blue-200 truncate">
                {previewFileName}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-gray-600">
              <span className="font-semibold shrink-0">Carpeta en Drive / Servidor:</span>
              <span className="font-mono text-[11px] text-gray-700 truncate" title={previewFolderPath}>
                {previewFolderPath}
              </span>
            </div>
          </div>
        </div>

        {/* PRIMARY SUBMIT BUTTON */}
        <button
          type="submit"
          disabled={isProcessing}
          className="w-full h-12 bg-[#3b8ed0] hover:bg-[#36719f] active:bg-[#2b6cb0] disabled:bg-blue-300 text-white font-bold text-sm tracking-wide rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>UNIFICANDO PDF Y SUBIENDO A GOOGLE DRIVE...</span>
            </>
          ) : (
            <>
              <span>EMITIR EXPEDIENTE DIGITAL</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Google Drive Folder Picker Modal */}
      {isDrivePickerOpen && (
        <Suspense fallback={null}>
          <GoogleDrivePickerModal
            isOpen={isDrivePickerOpen}
            onClose={() => setIsDrivePickerOpen(false)}
            onSelectFolder={(folderInfo) => {
              setDriveFolder(folderInfo);
              setStorageMode('drive');
            }}
            currentFolderInfo={driveFolder}
          />
        </Suspense>
      )}

      {/* User Confirmation Modal for Google Drive mutation */}
      {isConfirmModalOpen && (
        <Suspense fallback={null}>
          <DriveConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={() => setIsConfirmModalOpen(false)}
            onConfirm={processSubmission}
            isLoading={isProcessing}
            fileName={previewFileName}
            driveFolder={driveFolder}
            rol={cleanRol}
            categoria={cleanCat}
            tramite={cleanTra}
            filesCount={docFiles.length + planoFiles.length}
          />
        </Suspense>
      )}
    </div>
  );
};
