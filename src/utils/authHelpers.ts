/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const GCP_PROJECT_ID = 'gen-lang-client-0690966841';
export const GCP_PROJECT_NUMBER = '50102709123';
export const OAUTH_BRAND_NAME = "Nicolas Alvarado's Apps";

export interface ParsedAuthError {
  code: string;
  title: string;
  message: string;
  isTrustOrDomainIssue: boolean;
  troubleshootingSteps: string[];
}

export interface GoogleVerificationUrls {
  projectId: string;
  projectNumber: string;
  consentScreenUrl: string;
  oauthClientsUrl: string;
  firebaseAuthDomainsUrl: string;
  currentHostname: string;
  currentOrigin: string;
}

/**
 * Returns direct links and current domain details needed to configure
 * Google Cloud OAuth Consent Screen and Firebase Authorized Domains.
 */
export function getGoogleCloudVerificationInfo(
  origin?: string
): GoogleVerificationUrls {
  const safeOrigin =
    (origin || (typeof window !== 'undefined' ? window.location.origin : '')).trim() ||
    'https://ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app';

  let hostname = 'ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app';
  try {
    const parsedHost = new URL(safeOrigin).hostname;
    if (
      parsedHost &&
      parsedHost !== 'localhost' &&
      parsedHost !== '127.0.0.1' &&
      !parsedHost.endsWith('.local')
    ) {
      hostname = parsedHost;
    }
  } catch {
    // Keep fallback hostname
  }

  return {
    projectId: GCP_PROJECT_ID,
    projectNumber: GCP_PROJECT_NUMBER,
    consentScreenUrl: `https://console.cloud.google.com/apis/credentials/consent?project=${GCP_PROJECT_ID}`,
    oauthClientsUrl: `https://console.cloud.google.com/apis/credentials?project=${GCP_PROJECT_ID}`,
    firebaseAuthDomainsUrl: `https://console.firebase.google.com/project/${GCP_PROJECT_ID}/authentication/settings`,
    currentHostname: hostname,
    currentOrigin: safeOrigin,
  };
}

/**
 * Converts raw Firebase Auth / Google OAuth popup errors into clear, actionable
 * Spanish messages without exposing cryptic technical codes to office users.
 */
export function parseGoogleAuthError(
  error: unknown,
  currentHostname?: string
): ParsedAuthError {
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message || '')
      : String(error || '');

  const combined = `${rawCode} ${rawMessage}`.toLowerCase();
  const hostLabel = currentHostname || 'este dominio';

  if (
    rawCode === 'auth/unauthorized-domain' ||
    combined.includes('unauthorized-domain')
  ) {
    return {
      code: 'auth/unauthorized-domain',
      title: 'Dominio pendiente de autorización en Firebase / Google',
      message: `El dominio "${hostLabel}" aún no figura en la lista de Dominios Autorizados de Firebase Authentication.`,
      isTrustOrDomainIssue: true,
      troubleshootingSteps: [
        `Agrega "${hostLabel}" en Firebase Console -> Authentication -> Settings -> Authorized domains.`,
        'Verifica que en Google Cloud -> Pantalla de consentimiento de OAuth estén autorizados "run.app" y "firebaseapp.com".',
      ],
    };
  }

  if (
    rawCode === 'auth/popup-blocked' ||
    combined.includes('popup-blocked')
  ) {
    return {
      code: 'auth/popup-blocked',
      title: 'Ventana emergente bloqueada por el navegador',
      message:
        'Tu navegador bloqueó la ventana oficial de inicio de sesión de Google.',
      isTrustOrDomainIssue: false,
      troubleshootingSteps: [
        'Haz clic en el ícono de ventana bloqueada en la barra de direcciones (arriba a la derecha) y selecciona "Permitir siempre ventanas emergentes".',
        'Luego presiona nuevamente "Iniciar sesión con Google".',
      ],
    };
  }

  if (
    rawCode === 'auth/popup-closed-by-user' ||
    rawCode === 'auth/cancelled-popup-request' ||
    combined.includes('popup-closed-by-user') ||
    combined.includes('cancelled-popup-request')
  ) {
    return {
      code: rawCode || 'auth/popup-closed-by-user',
      title: 'Inicio de sesión cancelado antes de completar',
      message:
        'La ventana de Google se cerró antes de autorizar el acceso a Drive.',
      isTrustOrDomainIssue: true,
      troubleshootingSteps: [
        'Si Google mostró "Esta aplicación no está verificada", revisa la guía "¿Cómo marcar la app como Sitio Seguro?" aquí mismo.',
        'Como alternativa temporal mientras se verifica en Google Cloud, puedes hacer clic en "Configuración avanzada" -> "Ir a la app" dentro de la ventana de Google.',
      ],
    };
  }

  if (
    combined.includes('access_denied') ||
    combined.includes('admin_policy_enforced') ||
    combined.includes('org_internal')
  ) {
    return {
      code: 'access_denied',
      title: 'Acceso restringido por política de Google o app en prueba',
      message:
        'Google bloqueó el acceso porque la cuenta no está en la lista de Usuarios de Prueba o la app OAuth aún no está verificada/interna.',
      isTrustOrDomainIssue: true,
      troubleshootingSteps: [
        'Si es cuenta municipal Google Workspace, cambia el Tipo de usuario a "Interno" en Google Cloud OAuth Consent Screen.',
        'Si es cuenta @gmail.com, agrega el correo en "Usuarios de prueba (Test users)" en Google Cloud Console.',
      ],
    };
  }

  if (
    rawCode === 'auth/network-request-failed' ||
    combined.includes('network-request-failed')
  ) {
    return {
      code: 'auth/network-request-failed',
      title: 'Sin conexión con los servidores de Google',
      message:
        'No se pudo contactar a Google Auth. Revisa la conexión a internet o el firewall municipal.',
      isTrustOrDomainIssue: false,
      troubleshootingSteps: [
        'Verifica conexión a internet y que accounts.google.com no esté bloqueado.',
      ],
    };
  }

  return {
    code: rawCode || 'auth/unknown',
    title: 'No se pudo completar el inicio de sesión con Google',
    message:
      rawMessage && !rawMessage.startsWith('Firebase:')
        ? rawMessage
        : 'Ocurrió un error al autenticar la cuenta de Google. Intenta nuevamente o revisa la configuración de Sitio Seguro.',
    isTrustOrDomainIssue: true,
    troubleshootingSteps: [
      'Asegúrate de permitir ventanas emergentes y revisar la guía de "Sitio Seguro" si aparece una advertencia de Google.',
    ],
  };
}
