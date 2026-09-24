import assert from 'node:assert/strict';
import test from 'node:test';
import { listingLink, listingLinkTarget } from '../lib/listing-links.ts';

test('different listings have distinct links and round-trip to the correct record', () => {
  const origin = 'https://example.com';
  const first = listingLink(origin, 123);
  const second = listingLink(origin, 456);
  assert.notEqual(first, second);
  assert.deepEqual(listingLinkTarget(new URL(first).search), { id: 123, album: false });
  assert.deepEqual(listingLinkTarget(new URL(second).search), { id: 456, album: false });
});
test('copied links exclude previous query parameters and fragments', () => {
  assert.equal(listingLink('https://example.com/?album=7#photos', 123), 'https://example.com/?listing=123');
});
test('existing photo links still open albums and listing links take precedence', () => {
  assert.deepEqual(listingLinkTarget('?album=7'), { id: 7, album: true });
  assert.deepEqual(listingLinkTarget('?listing=123&album=7'), { id: 123, album: false });
});
test('missing and malformed identifiers never resolve to another listing', () => {
  for (const search of ['', '?listing=', '?listing=-1', '?listing=1.5', '?listing=1e2', '?listing=NaN', '?listing=9007199254740992']) {
    assert.equal(listingLinkTarget(search).id, null, search);
  }
});
