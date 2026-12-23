import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const LOOK = fileURLToPath(new URL('./src/look.json', import.meta.url));
const KEYS = ['jersey', 'ownJersey', 'sky', 'weather', 'time', 'scarf', 'dress'];

/* Lets the Customize panel save to src/look.json.
   It is part of the dev server only (pnpm dev), so it does not exist on the deployed site. */
const saveLook = {
  name: 'save-look',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__save-look', async (req, res) => {
      const reply = (status) => {
        res.statusCode = status;
        res.end();
      };
      // The JSON type stops other websites from posting here through your browser
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return reply(400);
      try {
        let body = '';
        for await (const part of req) if ((body += part).length > 1000) return reply(413);
        const look = JSON.parse(body);
        const clean = Object.fromEntries(KEYS.map((k) => [k, look[k]]));
        if (!Object.values(clean).every((v) => /^#?[\w-]{1,20}$/.test(v))) return reply(400);
        await writeFile(LOOK, JSON.stringify(clean, null, 2) + '\n');
        reply(204);
      } catch {
        reply(500);
      }
    });
  },
  // The page already shows the saved look, so it does not need to reload
  handleHotUpdate: ({ file, modules }) => (file === LOOK ? [] : modules),
};

export default {
  plugins: [saveLook],
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
};
