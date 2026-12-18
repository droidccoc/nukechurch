// npm run build legt die fertige Seite in docs/ ab. GitHub Pages liefert genau diesen Ordner aus.
import fs from 'node:fs';

/** Nur beim Entwickeln: nimmt die Protokollzeilen des Autopiloten an und hängt sie an tester/protokolle/<Tag>.jsonl an */
const protokoll = {
  name: 'protokoll', apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__protokoll', (req, res) => {
      const end = (code) => { res.statusCode = code; res.end(); };
      if (req.method !== 'POST' || !String(req.headers['content-type']).startsWith('application/json')) return end(405);
      let body = ''; req.on('data', (d) => { body += d; if (body.length > 20000) req.destroy(); });
      req.on('end', () => {
        try {
          const row = JSON.stringify(JSON.parse(body)), dir = new URL('./tester/protokolle/', import.meta.url), file = new URL(new Date().toISOString().slice(0, 10) + '.jsonl', dir);
          fs.mkdirSync(dir, { recursive: true }); if (fs.existsSync(file) && fs.statSync(file).size > 3e6) return end(507);      // höchstens 3 MB je Tag
          fs.appendFileSync(file, row + '\n'); end(204);
        } catch { end(400); }
      });
    });
  },
};

export default {
  plugins: [protokoll],
  base: './',                       // relative Pfade, damit die Seite auch unter /nukechurch/ läuft
  server: { host: true },   // host: auch im WLAN erreichbar, zum Testen am Handy
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
};
