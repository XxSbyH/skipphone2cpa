const fs = require('node:fs');
const path = require('node:path');

function requireField(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`session.json 缺少必需字段: ${fieldName}`);
  }

  return value;
}

function makeLastRefresh(expires, now) {
  if (typeof expires === 'number') {
    const timestamp = now.getTime();
    return Math.abs(expires) < 1_000_000_000_000
      ? Math.floor(timestamp / 1000)
      : timestamp;
  }

  if (typeof expires === 'string') {
    return now.toISOString();
  }

  throw new Error('session.json 字段 expires 必须是字符串或数字');
}

function buildAuthJson(session, now = new Date()) {
  const accessToken = requireField(session.accessToken, 'accessToken');
  const accountId = requireField(session.account && session.account.id, 'account.id');
  const email = requireField(session.user && session.user.email, 'user.email');
  const expires = requireField(session.expires, 'expires');

  return {
    access_token: accessToken,
    account_id: accountId,
    disabled: false,
    email,
    expired: expires,
    id_token: accessToken,
    last_refresh: makeLastRefresh(expires, now),
    refresh_token: null,
    type: 'codex'
  };
}

function convertSessionFile({
  inputPath = path.join(process.cwd(), 'session.json'),
  outputDir = process.cwd(),
  now = new Date()
} = {}) {
  const session = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const output = buildAuthJson(session, now);
  const outputPath = path.join(outputDir, `codex-${output.email}.json`);

  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  return outputPath;
}

if (require.main === module) {
  try {
    const outputPath = convertSessionFile();
    console.log(`已生成: ${outputPath}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  buildAuthJson,
  convertSessionFile
};
