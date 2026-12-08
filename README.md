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
1. Carga la **clave** una sola vez: pegá la cadena de 20 letras (ej. `AABCACBCACACCDACDBCD`) o usá los selectores. Queda guardada en el navegador (localStorage).
2. Pega el **código de entrega** del alumno → corrige al instante: correctas, nota (escala 0-10) y detalle pregunta por pregunta.
3. Las entregas se acumulan en una tabla; se pueden exportar a **CSV** (planilla) o a un **informe Markdown** con el detalle y las respuestas del coloquio.
4. El coloquio se evalúa con **rúbrica de 5 criterios** (0 a 3 puntos cada uno).

## Privacidad de la clave

La clave de respuestas **no está publicada en esta página**. La carga el profesor en su navegador y se guarda localmente (`localStorage`). Esto permite que el repositorio sea público sin filtrar las respuestas.

## Estructura

```
index.html       Interfaz (3 pestañas: alumno, corrección, RA)
styles.css       Estilos (con soporte de impresión / PDF)
exam-data.js     Enunciado completo del examen (sin clave)
app.js           Lógica: estado, autoguardado, codificación de entregas, corrección, exportaciones
```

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
