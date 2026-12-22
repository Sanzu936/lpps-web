// Monta out/ para publicar: la web nueva (web/, ya generada) y las muestras que siguen en /trabajos/ (public/trabajos/).
import { cpSync, rmSync, readdirSync } from 'node:fs';
rmSync('out', { recursive: true, force: true });
cpSync('web', 'out', { recursive: true });
for (const m of ['candela', 'oquedad', 'sigila']) cpSync(`public/trabajos/${m}`, `out/trabajos/${m}`, { recursive: true });
cpSync('public/og.jpg', 'out/og.jpg'); // la imagen que ya tienen guardada los enlaces compartidos
console.log('out/ listo:', readdirSync('out').join(' '));
