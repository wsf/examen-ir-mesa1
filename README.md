# Ingeniería de Requerimientos — Examen Final · Mesa 1

Página web interactiva para **resolver y corregir** el examen final de Ingeniería de Requerimientos (Facultad de Tecnología Informática — Ing. en Sistemas Informáticos).

- **Asignatura:** Ingeniería de Requerimientos · Curso T1-23-21
- **Profesor:** Alejandro Sartorio
- **Contenido:** 20 preguntas de opción múltiple + coloquio individual con caso (3 consignas)

## Cómo se usa

### Alumno/a — pestaña «Resolver el examen»
1. Completa apellido y nombre, legajo y fecha.
2. Responde las 20 preguntas (una sola opción cada una). Las respuestas **se guardan solas** en el navegador: podés recargar sin perder nada.
3. Desarrolla las 3 consignas del coloquio (caso de la clínica).
4. Pulsa **Generar entrega**: se produce un **código** (y un archivo `.json` descargable) que debe enviarse al profesor.

### Profesor — pestaña «Corrección»
1. Carga la **clave** una sola vez: pegá la cadena de 20 letras (A-D) o usá los selectores. Queda guardada en el navegador (localStorage).
2. Pega el **código de entrega** del alumno → corrige al instante: correctas, nota (escala 0-10) y detalle pregunta por pregunta.
3. Las entregas se acumulan en una tabla; se pueden exportar a **CSV** (planilla) o a un **informe Markdown** con el detalle y las respuestas del coloquio.
4. El coloquio se evalúa con **rúbrica de 5 criterios** (0 a 3 puntos cada uno).

## Privacidad de la clave

La clave de respuestas **no está publicada en esta página**. La carga el profesor en su navegador y se guarda localmente (`localStorage`). Esto permite que el repositorio sea público sin filtrar las respuestas.

## Estructura

```
banco/preguntas.json   TODAS las preguntas, sin respuestas  [público]
banco/clave.json       respuesta correcta por pregunta      [PRIVADO — gitignore]
examenes/mesa1.json    qué preguntas forman el examen + meta + coloquio
build.js               genera exam-data.js (web) y las referencias del bot
exam-data.js           GENERADO — lo consume index.html/app.js
index.html             Interfaz (3 pestañas: alumno, corrección, RA)
styles.css             Estilos (con soporte de impresión / PDF)
app.js                 Lógica: estado, autoguardado, entregas, corrección, exportaciones
build_standalone.py    Genera la versión de archivo único (offline)
codificar_entrega.py   Código de entrega IR1- ↔ JSON (para la CLI / el bot)
```

## Reajustar el examen (batería de preguntas)

Una sola fuente alimenta **la página web y el bot de Telegram**:

1. **Agregar o editar preguntas** → `banco/preguntas.json`
   ```json
   { "id": "IR-021", "tema": "Trazabilidad",
     "texto": "¿…?",
     "opciones": { "A": "…", "B": "…", "C": "…", "D": "…" } }
   ```
   La respuesta correcta **no** va acá (el repo es público): va en `banco/clave.json`
   (`{"IR-021": "C"}`), que está en `.gitignore`.
2. **Armar el examen** → `examenes/mesa1.json`: la lista `preguntas` define el orden y la
   selección de ids. Para otro examen, copiá el archivo como `examenes/mesa2.json`.
3. **Compilar y publicar**:
   ```bash
   node build.js --examen mesa1 --skill ~/.hermes/profiles/examenes/skills/examen-ir-mesa1
   python3 build_standalone.py
   git add -A && git commit -m "..." && git push
   ```
   `build.js` valida ids, opciones A-D, que la clave esté completa y **aborta si detecta la
   clave dentro de `exam-data.js`**.

## Formato del código de entrega

`IR1-<base64url(JSON)>` con el siguiente contenido:

```json
{
  "v": 1,
  "examen": "IR-FINAL-MESA1",
  "alumno": { "nombre": "...", "legajo": "...", "fecha": "..." },
  "respuestas": { "1": "A", "2": "B", "...": "" },
  "coloquio": { "1": "...", "2": "...", "3": "..." },
  "faltantes": [],
  "entregado": "2026-12-08T12:00:00.000Z"
}
```

El mismo examen puede tomarse también por **Telegram**: el bot del agente `examenes` presenta las preguntas de a una, recibe las respuestas y devuelve la corrección.

---
Facultad de Tecnología Informática · Rosario · 2026
