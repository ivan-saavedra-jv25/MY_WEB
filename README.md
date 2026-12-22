# Portafolio de Iván Saavedra

Portafolio profesional de **Iván Saavedra**, Full-Stack Developer y Software Engineer, Ingeniero en Informática (Laravel, Java/Spring Boot, Python, React). Sitio estático publicado en GitHub Pages: [ivan-saavedra-jv25.github.io/MY_WEB](https://ivan-saavedra-jv25.github.io/MY_WEB/) · [GitHub](https://github.com/ivan-saavedra-jv25).

Sitio estático (HTML5, CSS3 y JavaScript vanilla). Sin frameworks; el único paso de build es un prerender que genera las páginas a partir de `templates/` y `data/` (ver Páginas). La única dependencia remota es Google Tag Manager (`GTM-MP4WDPLJ`, en el `<head>` de `templates/layout.html`), usado para analítica.

## Ejecutar
El HTML ya incluye el contenido prerenderizado (ver SEO), y `main.js` lo vuelve a pintar desde los JSON con `fetch`, por lo que **no funciona abriendo `index.html` con doble clic** (el navegador bloquea `file://`). Sirve la carpeta con cualquier servidor estático:

```
python -m http.server 8765
```
y abre http://localhost:8765. También sirve cualquier hosting estático (GitHub Pages, Netlify, etc.).

## Páginas
El sitio tiene seis páginas: `index.html`, `sobre-mi.html`, `experiencia.html`, `proyectos.html`, `formacion.html` y `contacto.html`. **Son archivos generados**: no los edites a mano, porque el prerender los reescribe.

- `templates/layout.html`: head, menú y pie comunes.
- `templates/<página>.html`: contenido propio de cada página.
- `data/pages.json`: orden y nombre en el menú, `title`, `description` y `sources` (archivos que definen el `lastmod` en el sitemap).

Para agregar una página, crea su plantilla, súmala a `data/pages.json` y ejecuta `node scripts/prerender.mjs && node scripts/sitemap.mjs`. Los enlaces antiguos como `/#formacion` redirigen a la página correspondiente (`LEGACY_SECTIONS` en `js/main.js`).

## Contenido (carpeta `data/`)
Cada área tiene su propio JSON; para cambiar un listado, edita solo ese archivo:

| Archivo | Alimenta |
|---|---|
| `about.json` | Datos de "Sobre mí" (ubicación, correo, idiomas, experiencia) |
| `areas.json` | Áreas de trabajo |
| `stack.json` | Stack tecnológico por grupos |
| `projects.json` | Proyectos destacados y secundarios |
| `experience.json` | Línea de tiempo (cada trabajo con `start` y `end` en formato `AAAA-MM`; `end: null` = actual). De aquí se **calculan** los años de experiencia y la cantidad de empresas |
| `education.json` | Título y enlace a la carpeta de certificados en Drive (la lista de certificados está en `assets/certificados/certificados.json`) |
| `platzi.json` | Bloque "Mi 2026 en Platzi" de Formación (copiada a mano del Rewind anual; Platzi no permite incrustarlo) |
| `person.json` | Datos estructurados `Person` (JSON-LD) |
| `contact.json` | Lista de contacto (GitHub, LinkedIn, correo, teléfono) y enlaces del hero |
| `repos.json` | Cuentas de GitHub, tamaño de página y exclusión de forks |

Las cifras calculadas (años = meses desde el inicio más antiguo hasta hoy, en años completos; empresas = nombres distintos) se insertan donde el HTML tiene `data-stat="years"` o `data-stat="companies"`, y en los textos de los JSON con `{years}` / `{companies}`.

Los iconos se indican por id del sprite en `templates/layout.html` (por ejemplo `i-mail`).

## SEO y contenido indexable
- **Sin depender de JavaScript:** `scripts/prerender.mjs` escribe en cada página (entre marcadores `<!--ssr:nombre-->…<!--/ssr:nombre-->`) lo que `main.js` pinta desde `data/*.json`: años y empresas, sobre mí, stack, formación, proyectos, experiencia, contacto y repositorios. Es idempotente. Ejecútalo con `node scripts/prerender.mjs` tras editar `data/*.json`; el workflow de despliegue lo corre antes de publicar (los años se recalculan en el cron diario).
- **Head:** title, description, canonical, robots, Open Graph, Twitter Card y JSON-LD `Person` salen de `data/pages.json` y `data/person.json`. El "más de 8 años" de esos textos es fijo: actualízalo a mano cuando cambie.
- **Imagen social:** `assets/images/og-image.png` (1200×630).
- **`sitemap.xml`** lo genera `scripts/sitemap.mjs` (el workflow lo corre al desplegar): páginas, `lastmod` según el último commit de contenido e imágenes de certificados. Envíalo en Google Search Console; Google no lee el `robots.txt` de una subcarpeta (`/MY_WEB/robots.txt`), así que no lo descubre por ahí.
- **Enlaces sociales permanentes:** GitHub, LinkedIn y correo están en el HTML (hero, contacto y pie de página), no solo en el JS.
- **Experiencia:** `js/experience.js` calcula años y empresas; lo usan el navegador, el prerender y las pruebas.

## Estructura
```
*.html                  Páginas generadas (no editar)
templates/              Plantilla común y contenido de cada página
css/styles.css          Tokens (:root), componentes, responsive, reduced-motion
scripts/fetch-repos.mjs  Genera data/repos-list.json en el CI
scripts/sitemap.mjs     Genera sitemap.xml
scripts/prerender.mjs   Genera las páginas desde templates/ y data/
robots.txt, sitemap.xml SEO
tests/                   Pruebas (node --test)
.github/workflows/      Despliegue a GitHub Pages
js/experience.js        Cálculo de años de experiencia y empresas
js/certificates.js      Ordena los certificados y arma sus enlaces
js/main.js              Tema claro/oscuro, menú móvil, enlaces antiguos, reveal, volver arriba
assets/images/         logo.svg (favicon) y og-image.png
assets/certificados/    certificados.json y miniaturas .webp (el PDF está en Drive)
```

## Personalizar
- Colores, radios, espaciados y tipografía: variables en `:root` de `css/styles.css` (tema claro en `:root[data-theme="light"]`).
- Contenido: editar `templates/`. Todo el texto proviene del CV.
- El CV está en Canva (botón "Ver CV" del encabezado). Para cambiar el enlace, edita el `href` de `.cv-btn` en `templates/layout.html`.

## Certificados en Google Drive
### Agregar un certificado
1. Sube el PDF a la carpeta de Drive y copia su ID desde el enlace.
2. Guarda la miniatura en `assets/certificados/` en formato `.webp` (`cwebp -q 85 imagen.png -o imagen.webp`).
3. Agrega la entrada en `assets/certificados/certificados.json` con `title`, `issuer`, `category` (tipo, usado en el resumen "Certificados por tipo"), `date`, `hours`, `type`, `thumbnail` (nombre del `.webp`) y `driveId`. Sin `driveId` se muestra solo la imagen, sin enlace.

Pruebas: `node --test tests/*.mjs`.

Al hacer clic, el certificado se abre en un visor modal (iframe de `drive.google.com/file/d/<driveId>/preview`, cierra con Esc, la X o clic fuera) con un botón "Abrir en Drive"; Ctrl/Cmd+clic lo abre directo en Drive.

## Repositorios de GitHub
Las cuentas se definen en `data/repos.json` (también `excludeForks` y `pageSize`).

- **En producción (CI/CD):** el workflow `.github/workflows/static.yml` ejecuta `scripts/fetch-repos.mjs` antes de publicar y genera `data/repos-list.json` (archivo ignorado por git). Corre en cada push a `main`, a diario a las 06:00 UTC y a mano desde la pestaña Actions. Usa el `GITHUB_TOKEN` del propio workflow, así que no hay límite práctico de consultas ni secretos que configurar.
- **Respaldo:** si ese archivo no existe (por ejemplo, al servir en local) o el paso falla, el navegador consulta la API pública de GitHub (60 consultas/hora por IP, caché de sesión de 1 h).
- **Local:** `node scripts/fetch-repos.mjs` genera el archivo para probar.
- Se excluyen los forks. Las descripciones y lenguajes son los de GitHub: agregar una descripción al repo la mejora en el sitio.

## Datos pendientes (no figuran en el CV, por eso no se incluyeron)
- Foto profesional (el hero usa una composición gráfica en CSS).
- Capturas reales o demos de los proyectos (se usan iconos ilustrativos).
- Nombre del banco del LMS (el CV solo indica "importante banco de Chile").
- Testimonios, métricas de clientes o porcentajes de habilidad.
- Formulario de contacto: no hay backend, por lo que se usan enlaces `mailto:` y `tel:`.
