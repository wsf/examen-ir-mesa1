# Ingeniería de Requerimientos — Exámenes interactivos

Aplicaciones web (HTML + CSS + JavaScript) para **tomar y corregir** exámenes de Ingeniería de
Requerimientos — Facultad de Tecnología Informática, Ing. en Sistemas Informáticos,
Prof. Alejandro Sartorio.

| Página | Qué es |
|---|---|
| `/final-2026/` | **Final de Ingeniería de Requerimientos 2026** (vigente): 12 preguntas de opción múltiple sobre casos + 3 consignas de desarrollo sobre el TP integrador |
| `/recuperatorio-mesa1/` | Recuperatorio de IR (instancia anterior): 20 preguntas + coloquio con caso |

## Cómo se usa la app del final

**Alumno/a** — completa sus datos (**apellido y nombre, legajo/DNI, comisión del TP y condición de
cursada: Regular / Globalizador / Promovido**), responde una pregunta por vez (con el caso de su bloque
siempre a la vista), puede retroceder, marcar ítems para revisar, ver un resumen con los ítems
en blanco y confirmar. Al confirmar obtiene un **comprobante** (intento + huella) y descarga el
**JSON de entrega**, que envía por el medio institucional. Las respuestas se guardan solas en el
navegador: se puede cerrar y retomar.

**Profesor** — al final, el alumno pulsa **«Cerrar examen y corregir»** y el profesor escribe su clave:
ahí mismo se confirma la entrega y aparece la **corrección completa** (aciertos de la Parte A,
puntos, la Parte B con la rúbrica y la **nota final**), con exportación a CSV e informe Markdown.
Para corregir en lote las entregas ya descargadas puede abrir `docente/docente.html` (archivo local,
**no publicado**). También puede tomar el examen por **Telegram** (bot del agente `examenes`,
skill `examen-ir-mesa1`).

> **Imprimir / PDF:** funciona en una pestaña normal del navegador. Si la app se ve dentro de un panel
> de vista previa (iframe), el diálogo de impresión está bloqueado y el botón descarga el
> **comprobante en HTML** listo para imprimir (Imprimir → Guardar como PDF). Los assets van
> versionados (`app.js?v=<hash>`) para que el navegador no sirva una versión vieja: si cambiás algo y
> no lo ves, recargá con ⌘⇧R.

## Referencias de estudio por ítem

Cada pregunta y cada consigna muestra, **arriba del enunciado**, su **Tema evaluado**, la
**Clase(s)** y la **Referencia de estudio** (enlace al [sitio de cátedra](https://teo-req-uai.netlify.app/)):

- **Toma cerrada** (`config.modo = "cerrada"`): la referencia se muestra como texto y el enlace se
  habilita **al entregar**.
- **Modo práctica** (`config.modo = "practica"`): el enlace está activo desde el inicio.

## Clave docente (cierre y corrección)

El **resumen**, la **confirmación de la entrega** y el panel **Modo docente** (nota y resultados)
piden la clave de la cátedra. La clave se define al compilar y **no se guarda en el repo**:

```bash
node build.js --examen final2026 --skill <ruta-skill> --clave-docente '<clave>'
```

Con esa clave, `build.js` genera `final-2026/docente-cifrado.json` con la clave de respuestas, la
rúbrica y el baremo cifrados (AES-256-GCM + PBKDF2-SHA256, 210.000 iteraciones). El texto plano
nunca llega al repositorio ni a lo que descarga el navegador del alumno; se descifra en memoria, en
el navegador del profesor, cuando escribe la clave.

## Privacidad — regla dura

Todo el material docente (clave, justificaciones, baremo, rúbrica y respuestas modelo) queda
**fuera** de lo que recibe el navegador del alumno:

- `banco/clave.json`, `banco/clave-desarrollos.json` y `docente/` están en `.gitignore`.
- La clave de respuestas viaja **cifrada** en `final-2026/docente-cifrado.json` (solo cifrado).
- `build.js` **aborta** si detecta la cadena de la clave o cualquier campo docente
  (`"correcta":`, `"baremo":`, `"rubricaB":`, `"modelos":`) dentro de `final-2026/exam-data.js`.
- El JSON que exporta el alumno solo contiene sus respuestas por ID original, sus textos y el
  comprobante: nunca la clave ni la devolución.

## Estructura

```
banco/preguntas.json          TODAS las preguntas, sin respuestas            [público]
banco/desarrollos.json        consignas de desarrollo                        [público]
banco/clave.json              respuesta correcta + justificación              [PRIVADO]
banco/clave-desarrollos.json  respuestas modelo + baremo + rúbrica            [PRIVADO]
examenes/final2026.json       composición del examen (casos, ids, config)     [público]
build.js                      compila la app del alumno + la app docente + la skill del bot
final-2026/                   app del alumno (index.html, app.js, styles.css, exam-data.js GENERADO)
herramientas/parsear_fuentes.py    parsea los .md docentes -> banco/*.json
herramientas/plantilla-docente.html plantilla de la app docente (recibe la clave en el build)
herramientas/build-recuperatorio.js build del examen anterior
docente/docente.html          app de corrección del profesor                [PRIVADO, generado]
recuperatorio-mesa1/          examen anterior (se conserva como referencia)
codificar_entrega.py          código IR1- <-> JSON (CLI / bot)
```

## Reajustar los exámenes (batería de preguntas)

Una sola fuente alimenta **la app del alumno, la app docente y el bot de Telegram**:

1. **Preguntas nuevas** → `banco/preguntas.json` (id, tema, texto, opciones A-D). La respuesta
   correcta va en `banco/clave.json` (`{"IR-021": {"letra": "C", "tema": "…", "justificacion": "…"}}`),
   nunca en el archivo público.
2. **Desarrollos** → `banco/desarrollos.json`; su respuesta modelo, en `banco/clave-desarrollos.json`.
3. **Armar el examen** → `examenes/final2026.json`: `casos`, la lista `preguntas` (define orden y
   selección), `desarrollos` y `config` (fecha, duración, puntaje de aprobación, política de IA).
4. **Compilar y publicar**:
   ```bash
   node build.js --examen final2026 --skill ~/.hermes/profiles/examenes/skills/examen-ir-mesa1
   git add -A && git commit -m "..." && git push
   ```

Si la cátedra entrega un Markdown nuevo (formato `FINAL_…_PROFE_V2.md` + `BANCO_…_PROFE.md`),
`python3 herramientas/parsear_fuentes.py` regenera el banco desde esos archivos sin transcribir
nada a mano.

## IDs estables y orden de opciones

- Cada ítem y cada opción tiene ID estable: `A01` es la pregunta, `A01-B` es el **texto B
  original** de esa pregunta. Se guarda y se corrige por ID original.
- El orden de las opciones se baraja por intento con una semilla derivada de
  `intento + id de pregunta`: cambia entre intentos y **queda igual al recargar**. La letra que
  ve el alumno es la posición en pantalla, no el ID original.

## Formato del JSON de entrega

```json
{
  "v": 1, "examen": "final2026", "intento": "F26-XXXXXXXX",
  "alumno": { "nombre": "…", "legajo": "…", "comision": "…", "condicion": "Regular|Globalizador|Promovido" },
  "iniciado": "…", "entregado": "…",
  "respuestas": { "A01": "B", "A02": "D" },
  "desarrollos": { "B01": "…" },
  "blancos": ["A05"], "marcadas": ["A01"],
  "orden_opciones": { "A01": ["B", "A", "D", "C"] },
  "comprobante": { "id": "F26-…", "hash": "hXXXXXXXX", "respondidas": 25, "total": 25, "blancos": 0 }
}
```

El prototipo no tiene servidor: el comprobante se genera localmente y la entrega oficial es el
JSON. Reintentar la descarga produce **la misma** entrega (mismo intento y misma huella), así que
no se duplica.

---
Facultad de Tecnología Informática · Rosario · 2026

## Examen 2 · Final integrador 2026

Página: `examen2/` — 100 puntos, aprueba con 60.

| Parte | Contenido | Puntos |
|---|---|---|
| A | 13 de opción múltiple (3 c/u) | 39 |
| B | 5 de completar y asociar (1,5 por término + 1 por asociación) | 25 |
| C | 6 etapas de simulación del TP Integrador (6 c/u) | 36 |

- La parte C se recorre **etapa por etapa**, con los datos de las etapas anteriores a la vista.
- Corrección con clave docente: nota por parte y total sobre 100.
- Código de entrega con prefijo `IR2-` (base64 del JSON) para corregir desde el PDF.
- Clave cifrada: `examen2/clave-cifrada.json`; en claro solo en `docente/clave-examen2.json` (no se publica).

Comandos:

```bash
node herramientas/cifrar_examen2.js 'ir2026ir'      # regenera la clave cifrada
node herramientas/gen_respuestas_examen2.js        # documento de corrección
```
