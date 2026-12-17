import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVELOPMENT_APP_URL,
  SHARED_APP_URL,
  detectStudioPreview,
  resolveShareableAppUrl,
  isDevPreviewOrigin,
} from './environment';

test('resolveShareableAppUrl preserves live ais-dev URL so preview links never 404', () => {
  assert.equal(
    resolveShareableAppUrl(DEVELOPMENT_APP_URL),
    DEVELOPMENT_APP_URL
  );
});

test('resolveShareableAppUrl converts localhost and empty origins to DEVELOPMENT_APP_URL', () => {
  assert.equal(resolveShareableAppUrl('http://localhost:3000'), DEVELOPMENT_APP_URL);
  assert.equal(resolveShareableAppUrl('http://127.0.0.1:3000'), DEVELOPMENT_APP_URL);
  assert.equal(resolveShareableAppUrl(''), DEVELOPMENT_APP_URL);
  assert.equal(resolveShareableAppUrl('null'), DEVELOPMENT_APP_URL);
});

test('resolveShareableAppUrl preserves ais-pre and custom production URLs without query strings', () => {
  assert.equal(
    resolveShareableAppUrl(`${SHARED_APP_URL}/?preview=true`),
    SHARED_APP_URL
  );
  assert.equal(
    resolveShareableAppUrl('https://dom-eltabo.web.app/'),
    'https://dom-eltabo.web.app'
  );
});

test('isDevPreviewOrigin identifies ais-dev and localhost vs published origins', () => {
  assert.equal(isDevPreviewOrigin(DEVELOPMENT_APP_URL), true);
  assert.equal(isDevPreviewOrigin('http://localhost:3000'), true);
  assert.equal(isDevPreviewOrigin(SHARED_APP_URL), false);
  assert.equal(isDevPreviewOrigin('https://dom-eltabo.web.app'), false);
});

test('detectStudioPreview returns true in iframe, localhost, or preview query', () => {
  const sharedHost = 'ais-pre-b5qw33vbiapsfix6btlzjg-348601264637.us-east1.run.app';
  const sameWin = {};

  assert.equal(
    detectStudioPreview({
      self: {},
      top: {},
      location: { hostname: sharedHost, search: '' },
    }),
    true
  );

  assert.equal(
    detectStudioPreview({
      self: sameWin,
      top: sameWin,
      location: { hostname: sharedHost, search: '?preview=true' },
    }),
    true
  );

  assert.equal(
    detectStudioPreview({
      self: sameWin,
      top: sameWin,
      location: { hostname: 'localhost', search: '' },
    }),
    true
  );

  assert.equal(
    detectStudioPreview({
      self: sameWin,
      top: sameWin,
      location: { hostname: sharedHost, search: '' },
    }),
    false
  );
});
