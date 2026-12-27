import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import aliases from './player-aliases.json' with { type: 'json' };

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'error',
});
try {
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  for (const [name, original] of Object.entries(aliases)) {
    const source = await readFile(join('public', 'players', original));
    const built = await readFile(join('dist', 'players', name));
    assert.deepEqual(built, source, name);
    const response = await fetch(origin + 'players/' + encodeURIComponent(name) + '?v=1');
    assert.equal(response.status, 200, name);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), source, name);
  }
  console.log('Verified player aliases in Vite and dist:', Object.keys(aliases).length);
} finally {
  await server.close();
}
