import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GCP_PROJECT_ID,
  getGoogleCloudVerificationInfo,
  parseGoogleAuthError,
} from './authHelpers';

test('getGoogleCloudVerificationInfo returns valid console URLs and parsed hostname', () => {
  const info = getGoogleCloudVerificationInfo(
    'https://ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app'
  );
  assert.equal(info.projectId, GCP_PROJECT_ID);
  assert.equal(
    info.currentHostname,
    'ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app'
  );
  assert.ok(info.consentScreenUrl.includes(GCP_PROJECT_ID));
  assert.ok(info.firebaseAuthDomainsUrl.includes(GCP_PROJECT_ID));

  const localInfo = getGoogleCloudVerificationInfo('http://localhost:3000');
  assert.equal(
    localInfo.currentHostname,
    'ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app'
  );
});

test('parseGoogleAuthError maps unauthorized-domain cleanly with hostname', () => {
  const parsed = parseGoogleAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'dom.eltabo.cl'
  );
  assert.equal(parsed.code, 'auth/unauthorized-domain');
  assert.equal(parsed.isTrustOrDomainIssue, true);
  assert.ok(parsed.message.includes('dom.eltabo.cl'));
});

test('parseGoogleAuthError maps popup-blocked cleanly', () => {
  const parsed = parseGoogleAuthError({
    code: 'auth/popup-blocked',
    message: 'Unable to open popup',
  });
  assert.equal(parsed.code, 'auth/popup-blocked');
  assert.equal(parsed.isTrustOrDomainIssue, false);
  assert.ok(parsed.title.toLowerCase().includes('bloqueada'));
});

test('parseGoogleAuthError maps popup-closed-by-user and access_denied to trust guidance', () => {
  const closed = parseGoogleAuthError({ code: 'auth/popup-closed-by-user' });
  assert.equal(closed.isTrustOrDomainIssue, true);
  assert.ok(closed.troubleshootingSteps.length >= 2);

  const denied = parseGoogleAuthError({ message: 'Error 403: access_denied' });
  assert.equal(denied.code, 'access_denied');
  assert.equal(denied.isTrustOrDomainIssue, true);
});
