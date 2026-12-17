import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

const inherited = {...process.env};
for (const key of Object.keys(inherited)) {
  if (['VERCEL_ENV','NETLIFY','CONTEXT','NETLIFY_PREVIEW_SERVER'].includes(key) || key.startsWith('NEXT_PUBLIC_MELROMIN_')) delete inherited[key];
}
function result(env) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', 'await import("./next.config.mjs")'], {
    env:{...inherited,...env},encoding:'utf8'
  });
}
const safe = {
  NEXT_PUBLIC_MELROMIN_CLOUD_STAGING:'1',
  NEXT_PUBLIC_MELROMIN_STAGING_API_KEY:'synthetic-test-only',
  NEXT_PUBLIC_MELROMIN_STAGING_APP_ID:'synthetic-test-only',
  NEXT_PUBLIC_MELROMIN_STAGING_BUCKET:'melromincheck.firebasestorage.app',
};
assert.equal(result({VERCEL_ENV:'production'}).status,0);
assert.notEqual(result({VERCEL_ENV:'preview'}).status,0);
assert.notEqual(result({...safe, VERCEL_ENV:'production'}).status,0);
assert.notEqual(result({...safe, VERCEL_ENV:'preview',NEXT_PUBLIC_MELROMIN_STAGING_BUCKET:'unexpected.appspot.com'}).status,0);
assert.notEqual(result({...safe, VERCEL_ENV:'preview',NEXT_PUBLIC_MELROMIN_STAGING_API_KEY:''}).status,0);
assert.equal(result({...safe, VERCEL_ENV:'preview'}).status,0);
for (const context of ['deploy-preview','branch-deploy','preview-server','dev','custom-context']) {
  assert.notEqual(result({NETLIFY:'true',CONTEXT:context}).status,0);
  assert.equal(result({...safe,NETLIFY:'true',CONTEXT:context}).status,0);
}
assert.equal(result({NETLIFY:'true',CONTEXT:'production'}).status,0);
assert.notEqual(result({...safe,NETLIFY:'true',CONTEXT:'production'}).status,0);
assert.notEqual(result({NETLIFY_PREVIEW_SERVER:'true'}).status,0);
console.log('PASS: 19 Vercel and Netlify preview/production isolation checks; no network requests.');
