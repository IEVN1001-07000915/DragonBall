# DragonBall (PWA)

Aplicación web progresiva desarrollada con **Angular** que consume la API pública de
[Dragon Ball](https://web.dragonball-api.com/documentation) para mostrar un catálogo de personajes.

## Características

- Listado paginado de personajes con imagen, raza, afiliación y ki.
- Detalle del personaje: descripción, planeta de origen y transformaciones.
- Buscador interactivo (filtra mientras se escribe y tolera errores de escritura).
- Filtros por raza y afiliación, y personajes favoritos (guardados en `localStorage`).
- **PWA**: Service Worker, `manifest.webmanifest`, iconos, instalable y con soporte sin conexión.
- Aviso de modo sin conexión y aviso de nueva versión disponible.

## Estructura

```
src/app/
  models/            interfaces (Character, Planet, Transformation)
  services/          DragonBallService (consumo de la API con HttpClient)
  components/        character-card, character-detail
public/
  manifest.webmanifest, icons/, logo.webp
ngsw-config.json     estrategias de caché del Service Worker
docs/                documentación técnica (PDF) y evidencias
```

## Ejecución

```bash
npm install
npm run build
npx http-server dist/DragonBall/browser -p 8080 -c-1
```

Abrir `http://localhost:8080` (el Service Worker solo funciona en la compilación de producción
y desde `localhost` o HTTPS). Para desarrollo sin PWA: `npm start` → `http://localhost:4200`.

## Caché del Service Worker (`ngsw-config.json`)

| Recurso | Estrategia |
|---|---|
| Archivos de la app (JS, CSS, HTML, manifest) | `prefetch` |
| API (`dragonball-api.com/api/**`) | `freshness` (red primero, caché de respaldo, 5 s de timeout) |
| Imágenes de personajes | `performance` (caché primero, 7 días) |

## Cómo se convirtió en PWA

```bash
ng add @angular/pwa
```

Después se personalizaron el manifest (nombre, colores, iconos) y `ngsw-config.json`.
