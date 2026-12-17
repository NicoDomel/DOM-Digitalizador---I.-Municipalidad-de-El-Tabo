import React, { useState, useEffect, lazy, Suspense } from 'react';
import { 
  Folder, 
  HardDrive, 
  Users, 
  ChevronRight, 
  Check, 
  X, 
  Loader2, 
  FolderPlus, 
  ExternalLink, 
  AlertCircle,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Lock
} from 'lucide-react';
import { 
  initAuth, 
  googleSignIn, 
  getAccessToken, 
  logout, 
  getCurrentUser 
} from '../utils/googleAuth';
import { 
  listSharedDrives, 
  listFolders, 
  getOrCreateFolder, 
  DriveItem, 
  SharedDriveItem 
} from '../utils/googleDrive';
import { parseGoogleAuthError, ParsedAuthError } from '../utils/authHelpers';
import { DriveFolderInfo } from '../types';

const PrivacySecurityModal = lazy(() =>
  import('./PrivacySecurityModal').then((m) => ({ default: m.PrivacySecurityModal }))
);

interface GoogleDrivePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFolder: (folderInfo: DriveFolderInfo) => void;
  currentFolderInfo?: DriveFolderInfo | null;
}

interface BreadcrumbItem {
  id: string;
  name: string;
}

export const GoogleDrivePickerModal: React.FC<GoogleDrivePickerModalProps> = ({
  isOpen,
  onClose,
  onSelectFolder,
  currentFolderInfo,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'my_drive' | 'shared_drives'>('shared_drives');
  
  // Shared Drives
  const [sharedDrives, setSharedDrives] = useState<SharedDriveItem[]>([]);
  const [selectedSharedDrive, setSelectedSharedDrive] = useState<SharedDriveItem | null>(null);

  // Folder navigation
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [folders, setFolders] = useState<DriveItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<ParsedAuthError | null>(null);
  const [privacyGuideTab, setPrivacyGuideTab] = useState<'privacy' | 'trusted' | null>(null);

  // Selected folder for confirmation
  const [selectedFolder, setSelectedFolder] = useState<{ id: string; name: string } | null>(null);

  // New folder inline creation
  const [isCreatingFolder, setIsCreatingFolder] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>('');

  // Track Auth state
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = initAuth(
      (user) => {
        setIsAuthenticated(true);
        setUserEmail(user.email);
        loadInitialData();
      },
      () => {
        setIsAuthenticated(false);
        setUserEmail(null);
      }
    );

    const currentUser = getCurrentUser();
    if (currentUser) {
      setIsAuthenticated(true);
      setUserEmail(currentUser.email);
      loadInitialData();
    }

    return () => unsubscribe();
  }, [isOpen]);

  const loadInitialData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      // Load shared drives
      const sDrives = await listSharedDrives(token);
      setSharedDrives(sDrives);

      if (sDrives.length > 0) {
        setSelectedSharedDrive(sDrives[0]);
        setActiveTab('shared_drives');
        await loadFolderContents(sDrives[0].id, sDrives[0].id);
        setBreadcrumbs([{ id: sDrives[0].id, name: sDrives[0].name }]);
        setSelectedFolder({ id: sDrives[0].id, name: sDrives[0].name });
      } else {
        // Fallback to My Drive
        setActiveTab('my_drive');
        await loadFolderContents('root');
        setBreadcrumbs([{ id: 'root', name: 'Mi Unidad' }]);
        setSelectedFolder({ id: 'root', name: 'Mi Unidad' });
      }
    } catch (err: any) {
      setError(err?.message || 'Error cargando datos de Google Drive');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setIsAuthenticated(true);
        setUserEmail(res.user.email);
        await loadInitialData();
      }
    } catch (err: unknown) {
      const host = typeof window !== 'undefined' ? window.location.hostname : undefined;
      const parsed = parseGoogleAuthError(err, host);
      setAuthError(parsed);
      setError(parsed.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setIsAuthenticated(false);
    setUserEmail(null);
    setFolders([]);
    setBreadcrumbs([]);
    setSelectedFolder(null);
  };

  const loadFolderContents = async (folderId: string, driveId?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Token no disponible');
      
      const currentDriveId = activeTab === 'shared_drives' 
        ? (driveId || selectedSharedDrive?.id) 
        : undefined;

      const items = await listFolders(token, folderId, currentDriveId);
      setFolders(items);
    } catch (err: any) {
      setError(err?.message || 'Error al explorar carpetas');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSharedDrive = async (drive: SharedDriveItem) => {
    setSelectedSharedDrive(drive);
    setBreadcrumbs([{ id: drive.id, name: drive.name }]);
    setSelectedFolder({ id: drive.id, name: drive.name });
    await loadFolderContents(drive.id, drive.id);
  };

  const handleNavigateToFolder = async (folder: { id: string; name: string }) => {
    const newCrumbs = [...breadcrumbs, { id: folder.id, name: folder.name }];
    setBreadcrumbs(newCrumbs);
    setSelectedFolder(folder);
    await loadFolderContents(folder.id, selectedSharedDrive?.id);
  };

  const handleBreadcrumbClick = async (index: number) => {
    const targetCrumb = breadcrumbs[index];
    const newCrumbs = breadcrumbs.slice(0, index + 1);
    setBreadcrumbs(newCrumbs);
    setSelectedFolder(targetCrumb);
    await loadFolderContents(targetCrumb.id, selectedSharedDrive?.id);
  };

  const handleSwitchTab = async (tab: 'my_drive' | 'shared_drives') => {
    setActiveTab(tab);
    setError(null);
    if (tab === 'my_drive') {
      setSelectedSharedDrive(null);
      setBreadcrumbs([{ id: 'root', name: 'Mi Unidad' }]);
      setSelectedFolder({ id: 'root', name: 'Mi Unidad' });
      await loadFolderContents('root');
    } else {
      if (sharedDrives.length > 0) {
        const first = sharedDrives[0];
        setSelectedSharedDrive(first);
        setBreadcrumbs([{ id: first.id, name: first.name }]);
        setSelectedFolder({ id: first.id, name: first.name });
        await loadFolderContents(first.id, first.id);
      } else {
        setFolders([]);
        setBreadcrumbs([]);
        setSelectedFolder(null);
      }
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    setIsLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Token no disponible');

      const parentId = breadcrumbs.length > 0 
        ? breadcrumbs[breadcrumbs.length - 1].id 
        : (activeTab === 'shared_drives' && selectedSharedDrive ? selectedSharedDrive.id : 'root');

      const created = await getOrCreateFolder(
        token,
        newFolderName.trim(),
        parentId,
        selectedSharedDrive?.id
      );

      setNewFolderName('');
      setIsCreatingFolder(false);
      // Reload current folder contents
      await loadFolderContents(parentId, selectedSharedDrive?.id);
      setSelectedFolder({ id: created.id, name: created.name });
    } catch (err: any) {
      setError(err?.message || 'Error al crear la carpeta');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmSelection = () => {
    if (!selectedFolder) return;

    const info: DriveFolderInfo = {
      id: selectedFolder.id,
      name: selectedFolder.name,
      isSharedDrive: activeTab === 'shared_drives',
      driveId: selectedSharedDrive?.id,
      driveName: selectedSharedDrive?.name || 'Mi Unidad',
      webViewLink: `https://drive.google.com/drive/folders/${selectedFolder.id}`,
    };

    onSelectFolder(info);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-3xl rounded-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="bg-[#17375e] text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/40 rounded-lg">
              <HardDrive className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Seleccionar Carpeta Raíz en Google Drive</span>
                <span className="text-[10px] bg-emerald-500 text-white font-bold px-2 py-0.5 rounded uppercase">
                  Unidades Compartidas
                </span>
              </h3>
              <p className="text-xs text-blue-200">
                Elige la carpeta raíz donde se crearán las subcarpetas 1_ROL y se actualizará el Excel
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Bar */}
        <div className="bg-blue-50/70 border-b border-blue-100 px-6 py-2.5 flex items-center justify-between text-xs">
          {isAuthenticated ? (
            <div className="flex items-center gap-2 text-gray-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Conectado como: <strong className="text-gray-900">{userEmail}</strong></span>
            </div>
          ) : (
            <div className="text-gray-600 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Inicia sesión con tu cuenta de Google para acceder a las carpetas y unidades compartidas</span>
            </div>
          )}

          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-gray-500 hover:text-red-600 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          ) : null}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!isAuthenticated ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-inner">
                <HardDrive className="w-8 h-8" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h4 className="text-base font-bold text-gray-900">
                  Conexión Segura con Google Drive y Unidades Compartidas
                </h4>
                <p className="text-xs text-gray-600">
                  Permite guardar los expedientes PDF unidos en la estructura oficial{' '}
                  <code className="text-blue-700 font-mono font-bold">1_ROL / ROL / Categoría / Trámite</code>{' '}
                  y registrar cada digitalización en la bitácora Excel de tu carpeta.
                </p>
              </div>

              {/* Official Sign in with Google Button (.gsi-material-button) */}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isLoading}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    ) : (
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    )}
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoading ? 'Conectando con Google...' : 'Iniciar sesión con Google'}
                  </span>
                  <span style={{ display: 'none' }}>Iniciar sesión con Google</span>
                </div>
              </button>

              {/* Auth error guidance */}
              {authError && (
                <div className="max-w-lg w-full text-left bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-900 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-950">{authError.title}</p>
                      <p className="text-[11px] text-red-800 mt-0.5">{authError.message}</p>
                    </div>
                  </div>
                  {authError.troubleshootingSteps.length > 0 && (
                    <ul className="list-disc list-inside text-[11px] text-red-800 space-y-0.5 pl-1">
                      {authError.troubleshootingSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  )}
                  {authError.isTrustOrDomainIssue && (
                    <button
                      type="button"
                      onClick={() => setPrivacyGuideTab('trusted')}
                      className="inline-flex items-center gap-1.5 bg-white hover:bg-red-100 text-red-900 border border-red-300 font-bold text-[11px] px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Ver cómo marcar esta app como "Sitio Seguro"</span>
                    </button>
                  )}
                </div>
              )}

              {/* Transparency & Trust links */}
              <div className="max-w-lg w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-[11px] text-gray-600 space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 font-semibold">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Procesamiento 100% local en tu navegador • Tokens en memoria (sin servidores externos)</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setPrivacyGuideTab('trusted')}
                    className="inline-flex items-center gap-1 text-[#17375e] hover:text-blue-700 font-semibold hover:underline cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>¿Google muestra "App no verificada / Sitio no seguro"?</span>
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => setPrivacyGuideTab('privacy')}
                    className="text-gray-600 hover:text-gray-900 font-medium hover:underline cursor-pointer"
                  >
                    Política de Privacidad
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Tabs: Unidades Compartidas vs Mi Unidad */}
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('shared_drives')}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'shared_drives'
                        ? 'bg-[#17375e] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Unidades Compartidas ({sharedDrives.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchTab('my_drive')}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'my_drive'
                        ? 'bg-[#17375e] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Mi Unidad</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCreatingFolder(!isCreatingFolder)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 px-2.5 py-1.5 rounded border border-blue-200 transition-colors"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Nueva Carpeta</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (breadcrumbs.length > 0) {
                        loadFolderContents(
                          breadcrumbs[breadcrumbs.length - 1].id,
                          selectedSharedDrive?.id
                        );
                      }
                    }}
                    title="Recargar contenido"
                    className="p-1.5 text-gray-500 hover:text-gray-800 rounded hover:bg-gray-100 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Shared Drive selector if on shared_drives tab */}
              {activeTab === 'shared_drives' && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <label className="block text-[11px] font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                    Unidad Compartida Municipal:
                  </label>
                  {sharedDrives.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sharedDrives.map(drive => (
                        <button
                          key={drive.id}
                          type="button"
                          onClick={() => handleSelectSharedDrive(drive)}
                          className={`text-left p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                            selectedSharedDrive?.id === drive.id
                              ? 'bg-blue-50 border-blue-400 text-[#17375e] ring-1 ring-blue-400'
                              : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-800'
                          }`}
                        >
                          <span className="truncate flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{drive.name}</span>
                          </span>
                          {selectedSharedDrive?.id === drive.id && (
                            <Check className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">
                      No se detectaron unidades compartidas en esta cuenta. Puedes usar "Mi Unidad" o pedir acceso a la Unidad Compartida de la DOM.
                    </p>
                  )}
                </div>
              )}

              {/* Inline Folder Creation */}
              {isCreatingFolder && (
                <form
                  onSubmit={handleCreateFolder}
                  className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-2 animate-fade-in"
                >
                  <FolderPlus className="w-4 h-4 text-blue-600 shrink-0" />
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={e => setNewFolderName(e.target.value)}
                    placeholder="Nombre de la nueva carpeta (ej: Digitalizacion_DOM_2026)"
                    className="flex-1 bg-white border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={!newFolderName.trim() || isLoading}
                    className="bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-bold px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                  >
                    Crear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingFolder(false);
                      setNewFolderName('');
                    }}
                    className="text-gray-500 hover:text-gray-700 text-xs px-2 py-1.5"
                  >
                    Cancelar
                  </button>
                </form>
              )}

              {/* Breadcrumb Navigation */}
              <div className="flex items-center gap-1 text-xs text-gray-600 overflow-x-auto py-1 px-1 bg-gray-50 rounded-md border border-gray-200">
                <span className="text-[11px] font-bold text-gray-500 px-1">Ruta:</span>
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                    <button
                      type="button"
                      onClick={() => handleBreadcrumbClick(idx)}
                      className={`truncate max-w-[140px] px-1.5 py-0.5 rounded transition-colors ${
                        idx === breadcrumbs.length - 1
                          ? 'font-bold text-[#17375e] bg-blue-100/60'
                          : 'hover:text-blue-600 hover:underline'
                      }`}
                      title={crumb.name}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Folder List / Explorer */}
              <div className="border border-gray-200 rounded-lg min-h-[200px] max-h-[280px] overflow-y-auto divide-y divide-gray-100 bg-white">
                {isLoading ? (
                  <div className="h-48 flex flex-col items-center justify-center text-gray-500 text-xs gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                    <span>Explorando carpetas de Google Drive...</span>
                  </div>
                ) : folders.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-gray-400 text-xs gap-2 text-center p-4">
                    <Folder className="w-8 h-8 text-gray-300" />
                    <span>No hay subcarpetas dentro de esta ubicación.</span>
                    <span className="text-[11px] text-gray-500">
                      Puedes seleccionar esta misma carpeta como raíz o crear una subcarpeta nueva con el botón superior.
                    </span>
                  </div>
                ) : (
                  folders.map(folder => {
                    const isSelected = selectedFolder?.id === folder.id;
                    return (
                      <div
                        key={folder.id}
                        className={`px-4 py-2.5 flex items-center justify-between text-xs transition-colors ${
                          isSelected
                            ? 'bg-blue-50/80 text-[#17375e] font-semibold'
                            : 'hover:bg-gray-50 text-gray-800'
                        }`}
                      >
                        <div 
                          className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
                          onClick={() => setSelectedFolder({ id: folder.id, name: folder.name })}
                        >
                          <Folder className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600' : 'text-amber-500'}`} />
                          <span className="truncate">{folder.name}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedFolder({ id: folder.id, name: folder.name })}
                            className={`px-2 py-1 rounded text-[11px] transition-colors ${
                              isSelected
                                ? 'bg-blue-600 text-white font-bold'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {isSelected ? 'Seleccionada' : 'Elegir'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNavigateToFolder({ id: folder.id, name: folder.name })}
                            title="Entrar a esta carpeta"
                            className="p-1 hover:bg-gray-200 rounded text-gray-600 hover:text-blue-600"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Current Selection Summary */}
              {selectedFolder && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center justify-between text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-800">
                        Carpeta Raíz seleccionada para expedientes:
                      </span>
                      <p className="font-bold text-xs font-mono text-emerald-950 truncate max-w-lg">
                        {activeTab === 'shared_drives' && selectedSharedDrive
                          ? `[Unidad: ${selectedSharedDrive.name}] / ${selectedFolder.name}`
                          : `[Mi Unidad] / ${selectedFolder.name}`}
                      </p>
                    </div>
                  </div>

                  <a
                    href={`https://drive.google.com/drive/folders/${selectedFolder.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 hover:text-emerald-900 p-1.5 hover:bg-emerald-100 rounded inline-flex items-center gap-1 text-[11px]"
                    title="Abrir en Google Drive"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
          <p className="text-[11px] text-gray-500">
            Soporta carpetas en <strong className="text-gray-700">Mi Unidad</strong> y <strong className="text-gray-700">Unidades Compartidas</strong> de Google Workspace.
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={handleConfirmSelection}
                disabled={!selectedFolder}
                className="bg-[#17375e] hover:bg-[#1f4a7d] active:bg-[#122b49] text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Usar como Carpeta Raíz DOM</span>
              </button>
            )}
          </div>
        </div>
      </div>
      </div>

      {privacyGuideTab && (
        <Suspense fallback={null}>
          <PrivacySecurityModal
            isOpen={Boolean(privacyGuideTab)}
            initialTab={privacyGuideTab}
            onClose={() => setPrivacyGuideTab(null)}
          />
        </Suspense>
      )}
    </>
  );
};
