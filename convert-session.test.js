const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { convertSessionFile } = require('./convert-session');

function makeTempDir() {
  return fs.mkdtempSync(path.join(__dirname, '.tmp-test-'));
}

test('converts session.json into an email-named auth json file', () => {
  const tempDir = makeTempDir();
  const now = new Date('2026-05-20T08:09:10.000Z');

  try {
    fs.writeFileSync(
      path.join(tempDir, 'session.json'),
      JSON.stringify({
        accessToken: 'access-token-value',
        account: { id: 'account-123' },
        user: { email: 'user@example.com' },
        expires: '2026-05-21T00:00:00.000Z'
      }),
      'utf8'
    );

    const outputPath = convertSessionFile({
      inputPath: path.join(tempDir, 'session.json'),
      outputDir: tempDir,
      now
    });

    assert.equal(outputPath, path.join(tempDir, 'codex-user@example.com.json'));
    assert.deepEqual(JSON.parse(fs.readFileSync(outputPath, 'utf8')), {
      access_token: 'access-token-value',
      account_id: 'account-123',
      disabled: false,
      email: 'user@example.com',
      expired: '2026-05-21T00:00:00.000Z',
      id_token: 'access-token-value',
      last_refresh: '2026-05-20T08:09:10.000Z',
      refresh_token: null,
      type: 'codex'
    });
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('keeps numeric expires format for last_refresh', () => {
  const tempDir = makeTempDir();
  const now = new Date('2026-05-20T08:09:10.000Z');

  try {
    fs.writeFileSync(
      path.join(tempDir, 'session.json'),
      JSON.stringify({
        accessToken: 'token',
        account: { id: 456 },
        user: { email: 'num@example.com' },
        expires: 1790000000
      }),
      'utf8'
    );

    const outputPath = convertSessionFile({
      inputPath: path.join(tempDir, 'session.json'),
      outputDir: tempDir,
      now
    });

    const output = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    assert.equal(output.last_refresh, Math.floor(now.getTime() / 1000));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
