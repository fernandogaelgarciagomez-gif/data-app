# Servidor de partituras de Data Piano

Lee partituras en PDF y las convierte en MusicXML con [Audiveris](https://github.com/Audiveris/audiveris) (OMR). La app lo usa solo si `VITE_SERVIDOR_URL` está configurada. La API está en `docs/06-modelo-de-datos.md`, "API del servidor".

| Ruta | Qué hace |
|---|---|
| `GET /salud` | `{ ok, audiveris, motor }` |
| `POST /omr` | multipart `archivo` (PDF, máx. 20 MB) y `paginas` ("1-3,5", máx. 10) → `{ tareaId }` |
| `GET /estado/{id}` | `{ estado: en_cola, procesando, listo o error, progreso: 0–100, mensaje? }` |
| `GET /resultado/{id}` | `{ musicxml, confianza: [0–1 por compás] }` |

Un solo trabajo a la vez. Los archivos se borran una hora después.

**Confianza por compás:** Audiveris no la reporta, así que se estima. Un compás cuya duración no coincide con el compás de la pieza vale 0.4; si coincide, vale 1. La app marca en ámbar los compases con menos de 0.7.

## Desarrollo sin Audiveris
Con Python 3.11, desde esta carpeta y en PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest -q
```

Para correrlo con el motor de prueba, que siempre devuelve la misma partitura de 3 compases:

```powershell
$env:OMR_ENGINE = "fake"
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

Después pon `VITE_SERVIDOR_URL=http://localhost:8000` en `.env.local`, en la raíz de la app, y reinicia `pnpm dev`.

## Con Audiveris (Docker)
```bash
docker build -t data-servidor --build-arg AUDIVERIS_DEB_URL=<url del .deb para Ubuntu 22.04> .
docker run -p 8000:8000 data-servidor
```

O con `docker compose up`, que ya trae la URL de Audiveris 5.11.0; para otra versión, búscala en sus releases y ponla en `AUDIVERIS_DEB_URL`. Desde la raíz del proyecto, `docker compose up` levanta también la app en `localhost:8080`, ya apuntada a este servidor. Imagen construida y probada con PDFs reales el 2026-11-02 (resultados en `docs/10-pruebas.md`).

## Hugging Face Spaces
1. Crea un Space de tipo **Docker** con tu cuenta.
2. Sube el contenido de esta carpeta.
3. En la configuración del Space, agrega la variable `PORT=7860` y `ALLOWED_ORIGINS` con la URL de la app en Vercel.
4. En el README del Space agrega al inicio:

```yaml
---
title: Data Piano servidor
sdk: docker
app_port: 7860
---
```
