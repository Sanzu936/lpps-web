# LPPS · lppstech.com

**Web publicada (desde el 22-12-2026):** la versión de `web/` (HTML, CSS y JS ya generados; se edita en el proyecto webs-3d, `clientes/lpps-tech/fuente/`). `npm run build` la junta con las muestras de `/trabajos/` en `out/`, y Cloudflare la publica al subir a `main`. Aviso legal y privacidad siguen ocultos hasta tener los datos del titular.

**Volver a la web anterior:** revertir ese commit. Su código (Next.js) sigue en `src/` y se compila con `npm run build:anterior`. Lo que viene debajo es de esa versión.

Web de LPPS: una sola página (con transición 3D, scroll horizontal, mockups y antes/después) y tres páginas legales. Next.js con exportación estática: el resultado es HTML, CSS y JS que se sube a cualquier hosting.

## Ejecutar en local

```bash
npm install
npm run dev        # desarrollo en http://localhost:3000
```

## Generar la versión para publicar

```bash
npm run build      # genera la carpeta out/
npm start          # (opcional) sirve out/ en http://localhost:3000 para revisarla
```

## Desplegar

Sube **el contenido de la carpeta `out/`** a la raíz pública de tu hosting (`public_html`, `www`, etc.) por FTP o desde el gestor de archivos. No necesita Node ni base de datos. Cada página va en su carpeta con `index.html` (por ahora `/cookies/`), así que funciona en cualquier servidor (Apache, Nginx, Netlify, Vercel, Cloudflare Pages…).

### Publicar en una subcarpeta (por ejemplo, como demo)

Si la web no va en la raíz del dominio sino en una subcarpeta (`https://dominio/abc123/`), compílala indicando esa ruta:

```bash
BASE_PATH=/abc123 npm run build
```

y sube el contenido de `out/` a esa subcarpeta. Sin `BASE_PATH`, la web va en la raíz (lppstech.com).

## Cambiar el destino de «Agendar llamada»

Todos los botones «Agendar llamada» usan una sola constante en **`src/config/site.ts`**:

```ts
export const BOOKING_HREF = "#contacto";
```

Cámbiala por la URL de vuestra agenda (Calendly, Cal.com, Google Calendar…) y vuelve a ejecutar `npm run build`. Si es una URL externa, se abre en una pestaña nueva automáticamente. En ese mismo archivo están el teléfono y el correo.

## Aviso legal y política de privacidad (ocultos)

Están ocultos hasta tener los datos del titular: no se publican ni hay enlaces a ellos. El texto se conserva en `src/app/_ocultas/` (las carpetas que empiezan por `_` no generan páginas).

Faltan, marcados como **[Pendiente: …]**:

- `src/app/_ocultas/aviso-legal/page.tsx` (usa el componente `Titular` de `src/components/Legal.tsx`): nombre o razón social, NIF, domicilio y, solo si es una sociedad, los datos de inscripción en el registro mercantil.
- `src/app/_ocultas/privacidad/page.tsx` (tabla «Responsable del tratamiento»): nombre o razón social, NIF y domicilio.

Para publicarlos, sigue los pasos de `src/app/_ocultas/README.md`.

## Añadir proyectos de muestra a «Trabajos»

Los datos de la sección están en **`src/content/trabajos.ts`**. Mientras no haya proyectos de muestra, los mockups enseñan esta misma web y el antes/después compara su versión en plano con la terminada.

Para añadir un proyecto:

1. Guarda en `public/trabajos/` dos capturas de página completa (`.avif` y `.webp` con el mismo nombre): escritorio de unos 1000 px de ancho y móvil de unos 390 px.
2. Añade un objeto a `TRABAJOS` con `muestra: true`. Así aparece la etiqueta «Proyecto de muestra».
3. Para el antes/después, cambia `ANTES_DESPUES` con las dos capturas.

Las capturas de esta web se regeneran con `npm run capturas`, con la web servida en `http://localhost:4321`:

```bash
npm run build
npx serve out -l 4321
```

```bash
npm run capturas
npm run build
```

## Herramientas incluidas

- `scripts/gen-images.mjs`: genera imágenes con OpenRouter en el momento de construir. La clave se lee de `OPENROUTER_API_KEY` (ver `.env.example`) y nunca se guarda en el código.
- `scripts/fonts.sh`: recorta las tipografías a los glifos del español y a los rangos de peso y anchura que se usan.
- `scripts/assets.mjs`: textura de grano, favicon e icono.
- `scripts/signatures.mjs`: trazados de las firmas manuscritas (tipografía EMS Allure, licencia OFL).

## Tecnología

Next.js 15 (exportación estática), GSAP + ScrollTrigger y Lenis (cargados tras el primer pintado), Three.js con React Three Fiber y shaders GLSL propios para el fondo 3D. Sin cookies ni analítica de terceros.
