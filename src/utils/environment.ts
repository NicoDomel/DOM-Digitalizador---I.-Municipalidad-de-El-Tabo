/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const DEVELOPMENT_APP_URL =
  'https://ais-dev-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app';

export const SHARED_APP_URL =
  'https://ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app';

export interface WindowLocationLike {
  self: unknown;
  top: unknown;
  location: {
    origin?: string;
    hostname?: string;
    search?: string;
  };
}

/**
 * Pure helper to detect whether the app is running inside the AI Studio Preview
 * (iframe, preview query param, or local dev host).
 */
export function detectStudioPreview(win?: WindowLocationLike | null): boolean {
  if (!win) return false;

  try {
    if (win.self !== win.top) {
      return true;
    }
  } catch {
    return true;
  }

  try {
    const params = new URLSearchParams(win.location.search || '');
    if (
      params.get('preview') === 'true' ||
      params.get('preview') === '1' ||
      params.get('dev') === 'true'
    ) {
      return true;
    }
  } catch {
    // Ignore query param parsing errors
  }

  const host = (win.location.hostname || '').toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local')
  ) {
    return true;
  }

  return false;
}

/**
 * Detects whether the application is running inside the AI Studio Preview environment
 * (inside the preview iframe, in local development, or with ?preview=true parameter).
 *
 * When users paste the public URL directly into their external browser on office PCs,
 * this returns false so developer/install options remain completely hidden and clean.
 */
export function isStudioPreview(): boolean {
  if (typeof window === 'undefined') return false;

  let isIframe = false;
  try {
    isIframe = window.self !== window.top;
  } catch {
    isIframe = true;
  }

  if (isIframe) return true;

  return detectStudioPreview({
    self: window.self,
    top: window.top,
    location: {
      origin: window.location.origin,
      hostname: window.location.hostname,
      search: window.location.search,
    },
  });
}

/**
 * Resolves the active live URL of the running application so opening or copying
 * the link NEVER sends the user to an unpublished 404 endpoint.
 *
 * - Preserves live `https://` origins (both `ais-dev-*` when running in preview
 *   and `ais-pre-*` or custom domains once published/shared).
 * - Replaces `localhost` / `127.0.0.1` / empty origins with the active development URL.
 */
export function resolveShareableAppUrl(origin?: string): string {
  const raw = (origin || '').trim().replace(/\/+$/, '');
  if (!raw || raw === 'null' || raw.startsWith('file:')) {
    return DEVELOPMENT_APP_URL;
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();

    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.local')
    ) {
      return DEVELOPMENT_APP_URL;
    }

    return parsed.origin;
  } catch {
    return DEVELOPMENT_APP_URL;
  }
}

/**
 * Returns the active live URL for opening the app in Edge/Chrome.
 */
export function getShareableAppUrl(): string {
  if (typeof window === 'undefined') return DEVELOPMENT_APP_URL;
  return resolveShareableAppUrl(window.location.origin);
}

/**
 * Returns true if the current origin is the AI Studio dev preview (`ais-dev-*`)
 * rather than an already-published Shared App URL (`ais-pre-*` or custom domain).
 */
export function isDevPreviewOrigin(origin?: string): boolean {
  const target = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  try {
    const parsed = new URL(target);
    return (
      parsed.hostname.toLowerCase().startsWith('ais-dev-') ||
      parsed.hostname.toLowerCase() === 'localhost' ||
      parsed.hostname.toLowerCase() === '127.0.0.1'
    );
  } catch {
    return false;
  }
}
