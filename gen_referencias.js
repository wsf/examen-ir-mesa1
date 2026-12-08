#!/usr/bin/env node
/* Genera references/preguntas.md y references/clave.md de la skill examen-ir-mesa1
   a partir del enunciado canónico (exam-data.js) y de la clave propuesta.
   Uso: node gen_referencias.js <ruta-skill> */
const fs = require("fs");
const path = require("path");

const skillDir = process.argv[2];
if (!skillDir) { console.error("falta la ruta de la skill"); process.exit(2); }
const EXAM = require(path.join(__dirname, "exam-data.js"));

const CLAVE = "AABCCACBCACCDACBDCBC";
if (CLAVE.length !== EXAM.preguntas.length) { console.error("clave de largo incorrecto"); process.exit(1); }

const JUST = {
  1: "El software incluye programas, datos, documentación y conocimiento del dominio.",
  2: "Tres sentidos: condición necesaria, capacidad requerida y representación documentada.",
  3: "Esencial = del problema; accidental = de los medios usados para resolverlo (Brooks).",
  4: "Importan intereses, decisiones, conocimiento y relación con el sistema.",
  5: "Acordar términos (LEL) y validar escenarios con los interesados.",
  6: "Ordena investigación, decisiones, construcción y validación para corregir lo entendido.",
  7: "Se fijan capacidad y tiempo; el alcance se ajusta según valor y aprendizaje.",
  8: "Cada nivel de especificación prepara su comprobación correspondiente.",
  9: "Elicitación, especificación y validación intercambian conocimiento, modelos y feedback.",
  10: "Localiza diseño, código y pruebas afectados por el cambio.",
  11: "Problema a resolver / solución preferida / resultado supuesto.",
  12: "S = especificación del comportamiento requerido al software.",
  13: "«95 % de las búsquedas en menos de 2 s» es medible y comprobable.",
  14: "Conocimiento sobre necesidades, reglas, contexto y conflictos.",
  15: "Explorar dominios poco conocidos y descubrir temas nuevos.",
  16: "Diferir la crítica y registrar propuestas antes de evaluarlas.",
  17: "Base acordada y revisable de lo que el software debe satisfacer.",
  18: "2.2 Funciones del producto, dentro de la sección 2 (Overall description).",
  19: "Corrección = necesidades reales; completitud = ausencia de omisiones relevantes.",
  20: "Las personas relevantes le atribuyen una misma interpretación."
};

/* ---------- preguntas.md ---------- */
let p = `# Preguntas del examen final — Ingeniería de Requerimientos (Mesa 1)\n\n`;
p += `> Texto exacto para presentar por Telegram, una pregunta por mensaje. No parafrasear.\n`;
p += `> Fuente canónica: \`workspace/examen-ir-mesa1/exam-data.js\`. Generado automáticamente.\n\n`;
p += `**Modalidad:** ${EXAM.meta.modalidad} · **Curso:** ${EXAM.meta.curso} · **Profesor:** ${EXAM.meta.profesor}\n\n`;
p += `**Consigna:** ${EXAM.consigna}\n\n---\n\n`;
EXAM.preguntas.forEach(q => {
  p += `### Pregunta ${q.n} — ${q.tema}\n\n${q.texto}\n\n`;
  ["A", "B", "C", "D"].forEach(L => { p += `- **${L})** ${q.opciones[L]}\n`; });
  p += "\n";
});
p += `---\n\n## Coloquio individual\n\n${EXAM.coloquio.intro}\n\n`;
p += `### ${EXAM.coloquio.casoTitulo}\n\n${EXAM.coloquio.caso}\n\n`;
EXAM.coloquio.consignas.forEach(c => { p += `**Consigna ${c.n}.** ${c.texto}\n\n`; });
p += `### Criterios de evaluación del coloquio\n\n`;
EXAM.coloquio.criterios.forEach(c => { p += `- ${c}\n`; });

/* ---------- clave.md ---------- */
let c = `# Clave de corrección — examen final IR Mesa 1 (PRIVADA)\n\n`;
c += `> **No publicar.** No está en el repo público ni en la página de GitHub Pages.\n`;
c += `> Propuesta del agente: el profesor debe confirmarla antes de calificar.\n\n`;
c += `Cadena para pegar en la página de corrección (pestaña *Corrección* → campo «Cargar clave»):\n\n`;
c += "```\n" + CLAVE + "\n```\n\n";
c += `| # | Resp | Tema | Fundamento |\n|---|---|---|---|\n`;
EXAM.preguntas.forEach((q, i) => {
  c += `| ${q.n} | **${CLAVE[i]}** | ${q.tema} | ${JUST[q.n]} |\n`;
});
c += `\n**Escala:** nota = (correctas / 20) × 10, con un decimal.\n\n`;
c += `**Coloquio:** rúbrica de 5 criterios × 0-3 puntos (máximo 15): ` +
     EXAM.coloquio.criterios.join(" · ") + ".\n";

fs.mkdirSync(path.join(skillDir, "references"), { recursive: true });
fs.writeFileSync(path.join(skillDir, "references", "preguntas.md"), p, "utf8");
fs.writeFileSync(path.join(skillDir, "references", "clave.md"), c, "utf8");
console.log("OK preguntas.md:", p.length, "chars | clave.md:", c.length, "chars");
