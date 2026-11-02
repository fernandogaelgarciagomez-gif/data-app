# Servidor de partituras de Data: FastAPI + Audiveris (OMR).
# Construir:  docker build -t data-servidor servidor
# Correr:     docker run -p 8000:8000 data-servidor
#
# Audiveris se instala desde su paquete .deb para Ubuntu 22.04. La URL cambia con cada versión:
# revisa https://github.com/Audiveris/audiveris/releases y pásala con --build-arg AUDIVERIS_DEB_URL=...
# El .deb trae su propio Java. Su instalador registra un ícono de escritorio y falla si no existen esas carpetas.
# Audiveris pide GTK al arrancar aunque corra sin ventana, y el .deb no lo declara como dependencia.
FROM ubuntu:22.04

ARG AUDIVERIS_DEB_URL=""
ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    AUDIVERIS_CMD=/opt/audiveris/bin/Audiveris \
    PORT=8000

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl python3 python3-pip python3-venv \
      tesseract-ocr libfreetype6 fontconfig libgtk-3-0 \
 && if [ -n "$AUDIVERIS_DEB_URL" ]; then \
      curl -fsSL "$AUDIVERIS_DEB_URL" -o /tmp/audiveris.deb \
      && mkdir -p /usr/share/desktop-directories /usr/share/applications /usr/share/mime/packages \
      && apt-get install -y --no-install-recommends /tmp/audiveris.deb \
      && rm /tmp/audiveris.deb; \
    else \
      echo "AVISO: sin AUDIVERIS_DEB_URL; el servidor solo podrá usar OMR_ENGINE=fake"; \
    fi \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /srv
COPY requirements.txt .
RUN python3 -m pip install --no-cache-dir -r requirements.txt
COPY app ./app

# Hugging Face Spaces usa el puerto 7860 (se cambia con PORT)
EXPOSE 8000
CMD ["sh", "-c", "python3 -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
