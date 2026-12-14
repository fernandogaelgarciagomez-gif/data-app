# Demo en vivo (diapositiva 28)

Fernando hace toda la demo, en 4 pasos, con la canción del video `cancion_demo.mp4`:

1. **Conectar:** cable USB del teclado → aparece **CONECTADO** en verde.
2. **Video a partitura:** en Canciones → **Video a partitura**, enseñar cómo se elige `exposicion/demo/cancion_demo.mp4` y luego abrir la canción que ya está en **Mis canciones**. Leer este video de 1 minuto tarda unos 10 minutos en la laptop, así que se importa antes, no en vivo.
3. **A mi ritmo:** abrirla en Mis canciones y tocarla en notas que caen; fallar una nota a propósito para que salga la pista.
4. **Con el pulso:** tocarla con metrónomo y enseñar precisión, estrellas y el mapa de compases.

La app no necesita internet para nada de esto: el video se lee en la propia computadora y no se sube a ningún lado.

## Para quien pasa por el puesto

**Inicio → Modo exposición → Pantalla completa.** Minilecciones de un minuto, piezas conocidas que Bit acompaña y tres niveles. Para sumar una canción propia: al pie, **Elegir de Mis canciones**. Vuelve solo al menú y no toca el progreso. Detalle en `docs/modulos/14-modo-exposicion.md`.

## Forma principal: Brave con la página de Vercel

Doble clic en **Data Piano - Exposición**, en el Escritorio: abre <https://data-app-mocha.vercel.app> en Brave, sin servidor en la laptop (el servidor local se puede caer). Las canciones, el sonido y el registro del puesto se guardan en ese Brave.

Para que abra sin internet, antes hay que abrirla una vez con conexión y **dejarla abierta un minuto**: la copia tarda unos 25 segundos en terminar de guardarse. Comprobado el 2026-12-13 en Brave con la red cortada. Si sale **Hay una versión nueva de Data Piano**, presionar **Actualizar** en casa, no en el salón.

## Plan B: servidor local

```powershell
powershell -ExecutionPolicy Bypass -File exposicion/demo/iniciar_demo.ps1
```

Abre <http://localhost:4173> en Chrome o Edge. El script compila la app si falta o si el código cambió, y la sirve desde la laptop. Si el navegador avisa **Hay una versión nueva de Data Piano**, presionar **Actualizar**: las canciones guardadas no se borran.

## Un día antes, en casa y con internet

1. Abrir la app en Brave con el acceso directo y dejarla abierta un minuto.
2. **Ajustes → Sin internet → Guardar el sonido de piano** (si no, sin internet suena un piano sintético).
3. Importar el video una vez (paso 2) y dejar la canción guardada en Mis canciones: si en el salón falla la importación, la canción ya está ahí.
4. Ensayar los 4 pasos con el teclado.
5. Desconectar el wifi y repetirlos, para comprobar que todo funciona sin internet. Oír también **Ajustes → Práctica y Bit → Probar la voz**.
6. Borrar el registro del modo exposición que dejó el ensayo.

Usar siempre la misma dirección (`data-app-mocha.vercel.app`) y el mismo navegador (Brave): la canción importada y el sonido se guardan por dirección y por navegador.

**Plan B:** si falla el cable o el teclado, se toca con las teclas A S D F… de la laptop.
