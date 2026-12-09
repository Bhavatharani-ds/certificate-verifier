const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const apiHandler = require('../../api/index');
const { computeSha256, timingSafeEqualHex } = require('../src/utils/crypto');
const { detectFileSignature } = require('../src/middleware/upload');

test('SHA-256 hashes the exact file bytes and detects a one-byte change', () => {
  const original = Buffer.from('certificate bytes');
  const modified = Buffer.from(original);
  modified[0] ^= 1;

  const originalHash = computeSha256(original);
  assert.match(originalHash, /^[a-f0-9]{64}$/);
  assert.equal(timingSafeEqualHex(originalHash, computeSha256(original)), true);
  assert.equal(timingSafeEqualHex(originalHash, computeSha256(modified)), false);
});

test('hash comparison rejects malformed values', () => {
  const validHash = computeSha256(Buffer.from('certificate'));

  assert.equal(timingSafeEqualHex(validHash, 'not-a-hash'), false);
  assert.equal(timingSafeEqualHex(validHash, 'a'.repeat(63)), false);
  assert.equal(timingSafeEqualHex(null, validHash), false);
});

test('upload signature detection accepts supported file headers only', () => {
  assert.deepEqual(detectFileSignature(Buffer.from('%PDF-1.7\n')), {
    mimeType: 'application/pdf',
    ext: '.pdf',
  });
  assert.deepEqual(detectFileSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), {
    mimeType: 'image/png',
    ext: '.png',
  });
  assert.deepEqual(detectFileSignature(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x00, 0x00, 0x00, 0x00])), {
    mimeType: 'image/jpeg',
    ext: '.jpg',
  });
  assert.equal(detectFileSignature(Buffer.from('not a file')), null);
});

test('health endpoint returns an OK status without requiring a database connection', async () => {
  const server = http.createServer(apiHandler);
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });

  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api?__scvp_path=%2Fapi%2Fhealth`
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, 'OK');
    assert.equal(body.service, 'Student Certificate Verification Portal (SCVP)');
    assert.ok(Number.isFinite(Date.parse(body.timestamp)));
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
