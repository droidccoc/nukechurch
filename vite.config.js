// npm run build legt die fertige Seite in docs/ ab. GitHub Pages liefert genau diesen Ordner aus.
export default {
  base: './',                       // relative Pfade, damit die Seite auch unter /nukechurch/ läuft
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
};
