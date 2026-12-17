/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { DigitalizerForm } from './components/DigitalizerForm';
import { BitacoraRecord, DriveFolderInfo } from './types';
import { 
  getStoredFolder, 
  saveStoredFolder, 
  getFolderRemainingMinutes 
} from './utils/folderPersistence';
import { 
  HardDrive, 
  User, 
  Clock, 
  Monitor
} from 'lucide-react';
import { isStudioPreview } from './utils/environment';

const BitacoraView = lazy(() =>
  import('./components/BitacoraView').then((m) => ({ default: m.BitacoraView }))
);
const PythonCodeViewer = lazy(() =>
  import('./components/PythonCodeViewer').then((m) => ({ default: m.PythonCodeViewer }))
);
const NomenclaturaGuide = lazy(() =>
  import('./components/NomenclaturaGuide').then((m) => ({ default: m.NomenclaturaGuide }))
);
const BitacoraModal = lazy(() =>
  import('./components/BitacoraModal').then((m) => ({ default: m.BitacoraModal }))
);
const OfficeInstallModal = lazy(() =>
  import('./components/OfficeInstallModal').then((m) => ({ default: m.OfficeInstallModal }))
);
const PrivacySecurityModal = lazy(() =>
  import('./components/PrivacySecurityModal').then((m) => ({ default: m.PrivacySecurityModal }))
);

const TabLoadingFallback = () => (
  <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-xs text-gray-500">
    Cargando módulo...
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<'form' | 'bitacora' | 'code' | 'guide'>('form');
  const [baseFolder, setBaseFolder] = useState<string>('Z:/Servidor_DOM/Digitalizacion');
  
  // Persist Drive folder for 2 hours
  const [driveFolder, setDriveFolder] = useState<DriveFolderInfo | null>(() => getStoredFolder());
  const [remainingMinutes, setRemainingMinutes] = useState<number>(() => getFolderRemainingMinutes());
  
  const [usuario, setUsuario] = useState<string>('Nicolás A.');
  const [records, setRecords] = useState<BitacoraRecord[]>([]);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isOfficeModalOpen, setIsOfficeModalOpen] = useState(false);
  const [privacyModalTab, setPrivacyModalTab] = useState<'privacy' | 'trusted' | null>(null);

  // Update remaining time periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMinutes(getFolderRemainingMinutes());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSetDriveFolder = (folder: DriveFolderInfo | null) => {
    setDriveFolder(folder);
    setRecords([]); // Exclusively reset records when switching folder
    if (folder) {
      saveStoredFolder(folder);
      setRemainingMinutes(120); // 2 hours
    }
  };

  const handleEmitExpediente = (newRecord: BitacoraRecord) => {
    setRecords(prev => [newRecord, ...prev]);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#ebebeb] text-[#111111] font-sans antialiased">
      {/* LEFT SIDEBAR (Contains official El Tabo Coat of Arms logo & navigation) */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        recordCount={records.length} 
        onOpenOfficeModal={() => setIsOfficeModalOpen(true)}
        onOpenPrivacyModal={(tab = 'privacy') => setPrivacyModalTab(tab)}
      />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header Bar (Clean, without the image buttons as requested) */}
        <header className="bg-white border-b border-gray-200/90 px-6 py-3 flex items-center justify-between shrink-0 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#17375e] tracking-tight">
                Módulo de Digitalización de Expedientes
              </h2>
              <span className="bg-blue-100 text-[#17375e] text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                DOM El Tabo
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Plataforma oficial para estandarización y digitalización documental bajo nomenclatura municipal
            </p>
          </div>

          {/* Right Header Status Badges (Replacing the download buttons) */}
          <div className="flex items-center gap-3">
            {driveFolder ? (
              <div 
                className="bg-blue-50 border border-blue-200 text-[#17375e] text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-2xs"
                title={`Carpeta activa: ${driveFolder.name} (Persistente por 2 horas)`}
              >
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <HardDrive className="w-3.5 h-3.5 text-blue-600" />
                <span className="truncate max-w-[190px]">
                  {driveFolder.isSharedDrive ? `[Unidad] ${driveFolder.name}` : driveFolder.name}
                </span>
                <span className="text-[10px] bg-blue-200/80 text-blue-900 font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{remainingMinutes > 0 ? `${remainingMinutes}m` : '2h'}</span>
                </span>
              </div>
            ) : (
              <div className="bg-gray-100 border border-gray-200 text-gray-600 text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-[11px]">Carpeta Drive no seleccionada</span>
              </div>
            )}

            <div className="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-gray-900 font-bold">{usuario}</span>
            </div>

            {/* PC Install link button (Visible ONLY in preview, hidden when link is pasted in office browsers) */}
            {isStudioPreview() && (
              <button
                onClick={() => setIsOfficeModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                title="Abrir enlace e instrucciones para instalar en los computadores de la oficina (Solo visible en preview)"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Instalar en el PC</span>
                <span className="bg-emerald-800/80 text-[9px] font-extrabold uppercase px-1 py-0.5 rounded ml-0.5">
                  Preview
                </span>
              </button>
            )}
          </div>
        </header>

        {/* View Content (Scrollable) */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto pb-10">
            {activeTab === 'form' && (
              <DigitalizerForm
                onEmitExpediente={handleEmitExpediente}
                onOpenHelpModal={() => setIsHelpModalOpen(true)}
                baseFolder={baseFolder}
                setBaseFolder={setBaseFolder}
                usuario={usuario}
                setUsuario={setUsuario}
                driveFolder={driveFolder}
                setDriveFolder={handleSetDriveFolder}
              />
            )}

            {activeTab === 'bitacora' && (
              <Suspense fallback={<TabLoadingFallback />}>
                <BitacoraView 
                  records={records}
                  setRecords={setRecords}
                  baseFolder={baseFolder} 
                  driveFolder={driveFolder}
                />
              </Suspense>
            )}

            {activeTab === 'code' && (
              <Suspense fallback={<TabLoadingFallback />}>
                <PythonCodeViewer />
              </Suspense>
            )}

            {activeTab === 'guide' && (
              <Suspense fallback={<TabLoadingFallback />}>
                <NomenclaturaGuide />
              </Suspense>
            )}
          </div>
        </main>
      </div>

      {/* Help Modal (? button) for already digitalized records */}
      {isHelpModalOpen && (
        <Suspense fallback={null}>
          <BitacoraModal
            isOpen={isHelpModalOpen}
            onClose={() => setIsHelpModalOpen(false)}
            records={records}
          />
        </Suspense>
      )}

      {/* Office Install Modal (Zero warnings, zero admin required) */}
      {isOfficeModalOpen && (
        <Suspense fallback={null}>
          <OfficeInstallModal
            isOpen={isOfficeModalOpen}
            onClose={() => setIsOfficeModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Privacy Policy & Google Cloud Trusted App Guide Modal */}
      {privacyModalTab && (
        <Suspense fallback={null}>
          <PrivacySecurityModal
            isOpen={Boolean(privacyModalTab)}
            initialTab={privacyModalTab}
            onClose={() => setPrivacyModalTab(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
