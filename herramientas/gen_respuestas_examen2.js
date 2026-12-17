/* Genera el documento de corrección del examen2 (respuestas + baremo).
   Uso: node herramientas/gen_respuestas_examen2.js  */
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..");
global.window = {};
require(path.join(RAIZ, "examen2", "datos.js"));
const EXAM = global.window.EXAM;
const S = JSON.parse(fs.readFileSync(path.join(RAIZ, "docente", "clave-examen2.json"), "utf8"));

const L = [];
const w = (s) => L.push(s === undefined ? "" : s);

w("# Respuestas · Final integrador 2026");
w("");
w("**Ingeniería de Requerimientos · " + EXAM.meta.examen + " · Prof. " + EXAM.meta.profesor + "**");
w("");
w("Documento de corrección. **Uso docente**: no se publica.");
w("");
w("**Baremo.** " + S.baremo);
w("");
w("| Parte | Contenido | Puntos |");
w("|---|---|---|");
w("| A | " + EXAM.parteA.length + " de opción múltiple | 39 (3 por acierto) |");
w("| B | " + EXAM.parteB.length + " de completar y asociar | 25 (1,5 por término + 1 por asociación) |");
w("| C | " + EXAM.parteC.etapas.length + " etapas de simulación | 36 (6 por etapa) |");
w("| | **Total** | **100** — aprueba con 60 |");
w("");
w("---");
w("");

w("## Parte A · Opción múltiple (3 puntos cada una)");
w("");
w("| # | Ítem | Clase | Correcta | Por qué |");
w("|---|---|---|---|---|");
EXAM.parteA.forEach((q, i) => {
  const c = S.clave[q.id] || {};
  w(`| ${i + 1} | ${q.id} | ${q.clase} | **${c.letra}** | ${c.justificacion || ""} |`);
});
w("");
w("### Detalle");
w("");
EXAM.parteA.forEach((q, i) => {
  const c = S.clave[q.id] || {};
  w(`#### ${i + 1}. \`${q.id}\` — ${q.clase}`);
  w("");
  w(q.texto);
  w("");
  ["A", "B", "C", "D"].forEach((L2) => {
    w(`- ${L2 === c.letra ? "✅" : "▫️"} **${L2})** ${q.opciones[L2]}`);
  });
  w("");
  w(`**Correcta: ${c.letra}.** ${c.justificacion || ""}`);
  w("");
});
w("---");
w("");

w("## Parte B · Completar y asociar (5 puntos cada ejercicio)");
w("");
w("| Ejercicio | Clase | Espacio | Término | Ejemplo |");
w("|---|---|---|---|---|");
EXAM.parteB.forEach((b) => {
  const c = S.claveB[b.id] || {};
  b.espacios.forEach((e) => {
    w(`| ${b.id} | ${b.clase} | ${e.id}. ${e.texto} | **${c[e.id + "_termino"]}** | ${c[e.id + "_ejemplo"]} |`);
  });
});
w("");
w("### Ejemplos y banco de cada ejercicio");
w("");
EXAM.parteB.forEach((b) => {
  w(`#### \`${b.id}\` — ${b.clase}`);
  w("");
  w("Banco de términos: " + b.banco.join(" · "));
  w("");
  b.ejemplos.forEach((e) => w(`- **${e.id})** ${e.texto}`));
  w("");
});
w("Se admiten mayúsculas y variantes sin tilde en los términos.");
w("");
w("---");
w("");

w("## Parte C · Simulación del TP Integrador · La mediateca (6 puntos por etapa)");
w("");
w("| # | Ítem | Clase | Correcta | Por qué |");
w("|---|---|---|---|---|");
EXAM.parteC.etapas.forEach((e, i) => {
  const c = S.clave[e.id] || {};
  w(`| ${i + 1} | ${e.id} | ${e.clase} | **${c.letra}** | ${c.justificacion || ""} |`);
});
w("");
w("**Caso.** " + EXAM.parteC.intro);
w("");
w("### Detalle");
w("");
EXAM.parteC.etapas.forEach((e, i) => {
  const c = S.clave[e.id] || {};
  w(`#### ${i + 1}. \`${e.id}\` — ${e.clase}`);
  w("");
  if (e.situacion) w("**Datos nuevos:** " + e.situacion);
  w("");
  w(e.pregunta);
  w("");
  ["A", "B", "C", "D"].forEach((L2) => {
    w(`- ${L2 === c.letra ? "✅" : "▫️"} **${L2})** ${e.opciones[L2]}`);
  });
  w("");
  w(`**Correcta: ${c.letra}.** ${c.justificacion || ""}`);
  w("");
});
w("---");
w("");
w("*Generado desde el banco del repositorio. Si cambia la composición, regenerá este archivo.*");

const destino = path.join(RAIZ, "docente", "respuestas-examen2.md");
fs.writeFileSync(destino, L.join("\n") + "\n", "utf8");
console.log("escrito:", destino, "(" + L.length + " líneas)");
