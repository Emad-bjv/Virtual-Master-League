import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('late match responses cannot overwrite or evict a fresh schedule', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } });
  try {
    const { default: api, cachedGet, clearApiCache } = await server.ssrLoadModule('/src/services/api.js');
    const url = '/matches/admin-list/';
    for (const failed of [false, true]) {
      clearApiCache();
      let settle;
      let calls = 0;
      api.get = () => {
        calls++;
        if (calls > 1) return Promise.resolve('fresh');
        return new Promise((resolve, reject) => {
          settle = () => failed ? reject(new Error('late failure')) : resolve('old');
        });
      };
      const old = cachedGet(url);
      clearApiCache('/matches/');
      assert.equal(await cachedGet(url), 'fresh');
      settle();
      if (failed) await assert.rejects(old);
      else await old;
      assert.equal(await cachedGet(url), 'fresh');
      assert.equal(calls, 2);
    }
  } finally {
    await server.close();
  }
});
