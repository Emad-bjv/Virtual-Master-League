import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import aliases from './player-aliases.json' with { type: 'json' };

// Keep historical roster URLs valid in both Vite and static Android builds.
export default function playerAssets() {
  let directory;
  return {
    name: 'player-assets',
    configResolved(config) {
      directory = join(config.publicDir, 'players');
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url.startsWith('/players/')) return next();
        const [path, query] = req.url.split(/(?=\?)/, 2);
        let name;
        try {
          name = decodeURIComponent(path.slice('/players/'.length));
        } catch {
          return next();
        }
        if (Object.hasOwn(aliases, name)) {
          req.url = '/players/' + encodeURIComponent(aliases[name]) + (query || '');
        }
        next();
      });
    },
    generateBundle() {
      for (const [name, original] of Object.entries(aliases)) {
        this.emitFile({
          type: 'asset',
          fileName: 'players/' + name,
          source: readFileSync(join(directory, original)),
        });
      }
    },
  };
}
