import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  ExternalLink,
  X,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Building2,
  FileCheck2,
  KeyRound,
} from 'lucide-react';
import { getGoogleCloudVerificationInfo } from '../utils/authHelpers';

export type PrivacyModalTab = 'privacy' | 'trusted';

interface PrivacySecurityModalProps {
  isOpen: boolean;
  initialTab?: PrivacyModalTab;
  onClose: () => void;
}

export const PrivacySecurityModal: React.FC<PrivacySecurityModalProps> = ({
  isOpen,
  initialTab = 'trusted',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PrivacyModalTab>(initialTab);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const info = getGoogleCloudVerificationInfo();

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-security-modal-title"
    >
      <div className="bg-white w-full max-w-3xl rounded-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="bg-[#17375e] text-white px-6 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 border border-emerald-400/30 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 id="privacy-security-modal-title" className="font-bold text-base text-white">
                Seguridad, Privacidad y Verificación Google
              </h3>
              <p className="text-xs text-blue-200">
                DOM Digitalizador • I. Municipalidad de El Tabo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de privacidad y verificación"
            className="text-blue-200 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50 px-6 pt-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('trusted')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'trusted'
                ? 'border-[#17375e] text-[#17375e] bg-white rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
            <span>Marcar App como "Sitio Seguro" en Google</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-[#17375e] text-[#17375e] bg-white rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-blue-600" />
            <span>Política de Privacidad y Uso de Datos</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-3 text-xs text-gray-700 flex-1">
          {activeTab === 'trusted' ? (
            <div className="space-y-3">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-950 text-xs">
                    ¿Por qué Google muestra "Esta aplicación no está verificada / Volver a un sitio seguro"?
                  </h4>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Google protege automáticamente las cuentas que solicitan acceso a{' '}
                    <strong>Google Drive</strong> y <strong>Google Sheets</strong>. Ese aviso proviene
                    directamente de <code className="bg-amber-100 px-1 rounded">accounts.google.com</code>{' '}
                    y desaparece por completo configurando la Pantalla de Consentimiento de tu proyecto en Google Cloud.
                  </p>
                </div>
              </div>

              {/* Project quick facts */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 space-y-2">
                <p className="text-[11px] font-bold text-gray-800 uppercase tracking-wider">
                  Datos de tu Proyecto Google Cloud (para configuración):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="bg-white border border-gray-200 rounded p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block">ID del Proyecto</span>
                      <span className="font-mono font-bold text-gray-900 truncate block">
                        {info.projectId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('project', info.projectId)}
                      className="text-[11px] px-2 py-1 rounded border border-gray-200 hover:bg-gray-100 text-gray-700 shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'project' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'project' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>

                  <div className="bg-white border border-gray-200 rounded p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block">Dominio activo a autorizar</span>
                      <span className="font-mono font-bold text-gray-900 truncate block" title={info.currentHostname}>
                        {info.currentHostname}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('host', info.currentHostname)}
                      className="text-[11px] px-2 py-1 rounded border border-gray-200 hover:bg-gray-100 text-gray-700 shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'host' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'host' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 3 official Google Cloud options */}
              <div className="space-y-2.5">
                <div className="border border-emerald-200 bg-emerald-50/60 rounded-lg p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-emerald-700" />
                      Opción 1 (Recomendada para Municipalidad): Tipo "Interno"
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded uppercase">
                      Sin advertencias
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-900 leading-snug">
                    Si todos los funcionarios inician sesión con correos corporativos de{' '}
                    <strong>Google Workspace municipal</strong> (por ejemplo <code className="bg-white px-1 rounded">@eltabo.cl</code>),
                    entra a la Pantalla de consentimiento de OAuth y cambia <strong>User Type</strong> a{' '}
                    <strong>Interno (Internal)</strong>. Google la considerará verificada y segura de inmediato, sin revisión externa.
                  </p>
                </div>

                <div className="border border-blue-200 bg-blue-50/50 rounded-lg p-3 space-y-1">
                  <span className="font-bold text-[#17375e] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    Opción 2 (Cuentas @gmail.com de oficina): Agregar Usuarios de Prueba
                  </span>
                  <p className="text-[11px] text-gray-700 leading-snug">
                    Si usan correos personales <code className="bg-white px-1 rounded">@gmail.com</code>, deja el estado en{' '}
                    <strong>En prueba (Testing)</strong> y agrega los correos de tus colegas en{' '}
                    <strong>Usuarios de prueba (Test users)</strong> (hasta 100 cuentas). Para acceso público general sin lista, envía la app a{' '}
                    <strong>Verificación de OAuth de Google</strong> usando la Política de Privacidad incluida aquí y el dominio autorizado{' '}
                    <code className="bg-white px-1 rounded">run.app</code>.
                  </p>
                </div>

                <div className="border border-gray-200 bg-white rounded-lg p-3 space-y-1">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-indigo-600" />
                    Opción 3: Verificar Dominios Autorizados en Firebase Auth
                  </span>
                  <p className="text-[11px] text-gray-600 leading-snug">
                    Asegúrate de que el dominio actual (<code className="bg-gray-100 px-1 rounded">{info.currentHostname}</code>) esté agregado en{' '}
                    <strong>Firebase Authentication → Settings → Authorized domains</strong> para evitar el error <code className="bg-gray-100 px-1 rounded">auth/unauthorized-domain</code>.
                  </p>
                </div>
              </div>

              {/* Action links */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={info.consentScreenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#17375e] hover:bg-[#1f4a7d] text-white font-bold text-xs px-3.5 py-2 rounded-lg shadow-xs transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir Pantalla de Consentimiento OAuth</span>
                </a>

                <a
                  href={info.firebaseAuthDomainsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-100 text-[#17375e] font-semibold text-xs px-3.5 py-2 rounded-lg border border-gray-300 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>Abrir Dominios Autorizados Firebase</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4 leading-relaxed">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5">
                <h4 className="font-bold text-[#17375e] text-xs mb-1">
                  Declaración Oficial de Privacidad y Uso de Datos — DOM El Tabo
                </h4>
                <p className="text-[11px] text-gray-700">
                  <strong>DOM Digitalizador - I. Municipalidad de El Tabo</strong> es una aplicación institucional diseñada para la estandarización documental de expedientes municipales bajo nomenclatura oficial.
                </p>
              </div>

              <div className="space-y-2.5 text-[11px] text-gray-700">
                <div>
                  <h5 className="font-bold text-gray-900">1. Permisos de Google solicitados y finalidad exclusiva</h5>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-gray-600">
                    <li>
                      <strong>Google Drive (<code className="font-mono text-[10px]">auth/drive</code>):</strong> Se utiliza exclusivamente para explorar las carpetas o Unidades Compartidas elegidas por el funcionario, crear la jerarquía estándar <code className="font-mono text-[10px]">1_ROL / ROL / Categoría / Trámite</code> y subir el archivo PDF unificado del expediente.
                    </li>
                    <li>
                      <strong>Google Sheets (<code className="font-mono text-[10px]">auth/spreadsheets</code>):</strong> Se utiliza exclusivamente para leer y registrar filas en la planilla <code className="font-mono text-[10px]">MAESTRO_DIGITALIZACION_DOM</code> ubicada dentro de la carpeta raíz seleccionada.
                    </li>
                  </ul>
                </div>

                <div>
                  <h5 className="font-bold text-gray-900">2. Procesamiento 100% local en el navegador (Sin servidores externos)</h5>
                  <p className="mt-1 text-gray-600">
                    La unión de PDFs e imágenes (JPEG/PNG) se ejecuta íntegramente en la memoria del navegador del funcionario. La aplicación <strong>no transfiere, almacena ni indexa archivos ni credenciales en servidores de terceros</strong>.
                  </p>
                </div>

                <div>
                  <h5 className="font-bold text-gray-900">3. Protección de Tokens y Sesión</h5>
                  <p className="mt-1 text-gray-600">
                    El token de acceso temporal de Google OAuth se mantiene <strong>únicamente en memoria RAM</strong> durante la sesión activa (nunca se guarda en <code className="font-mono text-[10px]">localStorage</code> ni cookies persistentes) y se elimina al cerrar sesión o cerrar la pestaña.
                  </p>
                </div>

                <div>
                  <h5 className="font-bold text-gray-900">4. Cumplimiento Google API Services User Data Policy (Limited Use)</h5>
                  <p className="mt-1 text-gray-600">
                    El uso y la transferencia de información recibida desde las APIs de Google cumple estrictamente con la{' '}
                    <em>Google API Services User Data Policy</em>, incluidos los requisitos de <strong>Uso Limitado (Limited Use)</strong>. Ningún dato de Google Workspace es compartido, vendido ni utilizado para publicidad o entrenamiento de modelos de inteligencia artificial.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-gray-500">
            Proyecto GCP: <strong className="font-mono text-gray-700">{info.projectId}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#17375e] hover:bg-[#1f4a7d] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
