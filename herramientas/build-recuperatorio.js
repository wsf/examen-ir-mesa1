#!/usr/bin/env node
/* ============================================================
   Build del examen: una sola fuente -> página web + bot de Telegram
   ------------------------------------------------------------
   Fuentes (editá SOLO estas):
     banco/preguntas.json     todas las preguntas (sin respuestas)  [público]
     banco/clave.json         respuesta correcta por id             [PRIVADO, gitignore]
     examenes/<id>.json       qué preguntas forman el examen + meta + coloquio
   Salidas:
     exam-data.js             lo consume index.html / app.js         [público]
     <skill>/references/preguntas.md y clave.md   (con --skill)      [PRIVADO]

   Uso:
     node build.js                                  # genera exam-data.js (examen mesa1)
     node build.js --examen mesa1 --skill ~/.hermes/profiles/examenes/skills/examen-ir-mesa1
   ============================================================ */
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const EXAMEN = arg("--examen", "mesa1");
const SKILL = arg("--skill", "");
const LETRAS = ["A", "B", "C", "D"];

const leer = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const banco = leer("banco/preguntas.json");
const examen = leer(path.join("examenes", `${EXAMEN}.json`));
const hayClave = fs.existsSync("banco/clave.json");
const claveTodo = hayClave ? leer("banco/clave.json") : {};
const clave = claveTodo[examen.id] || claveTodo;  // el archivo tiene una sección por examen
const claveDe = (id) => { const v = clave[id]; return typeof v === "string" ? v : (v && v.letra) || ""; };

/* ---------- validaciones ---------- */
const errores = [];
const porId = new Map();
banco.forEach(q => {
  if (!q.id) errores.push("pregunta sin id");
  if (porId.has(q.id)) errores.push(`id duplicado: ${q.id}`);
  porId.set(q.id, q);
  if (!q.texto || !q.tema) errores.push(`${q.id}: falta texto o tema`);
  const ks = Object.keys(q.opciones || {});
  if (ks.length !== 4 || !LETRAS.every(L => q.opciones[L])) errores.push(`${q.id}: necesita exactamente las opciones A, B, C y D`);
  if ("correcta" in q || "respuesta" in q) errores.push(`${q.id}: la respuesta correcta NO va en banco/preguntas.json (va en banco/clave.json)`);
});
if (!examen.preguntas || !examen.preguntas.length) errores.push("el examen no tiene preguntas");
examen.preguntas.forEach(id => { if (!porId.has(id)) errores.push(`el examen referencia un id inexistente: ${id}`); });
if (hayClave) {
  examen.preguntas.forEach(id => {
    if (!LETRAS.includes(claveDe(id))) errores.push(`falta la respuesta correcta de ${id} en banco/clave.json`);
  });
}
if (errores.length) { console.error("✗ Build abortado:\n - " + errores.join("\n - ")); process.exit(1); }

/* ---------- salida 1: exam-data.js (SIN respuestas) ---------- */
const preguntas = examen.preguntas.map((id, i) => {
  const q = porId.get(id);
  return { n: i + 1, id: q.id, tema: q.tema, texto: q.texto, opciones: q.opciones };
});
const EXAM = {
  examenId: examen.id,
  titulo: examen.titulo,
  meta: examen.meta,
  resultados: examen.resultados || [],
  unidades: examen.unidades || "",
  consigna: examen.consigna || "",
  preguntas,
  coloquio: examen.coloquio || { intro: "", casoTitulo: "", caso: "", consignas: [], criterios: [] }
};
let out = `/* ============================================================\n`;
out += `   GENERADO AUTOMÁTICAMENTE por build.js — NO EDITAR A MANO.\n`;
out += `   Fuente: banco/preguntas.json + examenes/${examen.id}.json\n`;
out += `   Este archivo NO contiene la clave de respuestas.\n`;
out += `   ============================================================ */\n\n`;
out += `const EXAM = ${JSON.stringify(EXAM, null, 2)};\n\n`;
out += `if (typeof module !== "undefined") { module.exports = EXAM; }\n`;
fs.writeFileSync("exam-data.js", out);

/* ---------- verificación anti-fuga ---------- */
const claves = Object.values(clave).map(v => (typeof v === "string" ? v : (v && v.letra) || "")).filter(Boolean);
const fuga = claves.length && Object.entries(clave).every(([id, L]) => clave[id] === L)
  ? out.includes(JSON.stringify(claves.slice(0, 6)))
  : false;
if (fuga) { console.error("✗ ABORTADO: se detectó la clave de respuestas en exam-data.js"); process.exit(1); }
console.log(`✓ exam-data.js (${preguntas.length} preguntas, examen "${examen.id}")`);

/* ---------- salida 2: referencias de la skill (con clave) ---------- */
if (SKILL && hayClave) {
  let p = `# Preguntas del examen — ${examen.titulo}\n\n`;
  p += `> Texto exacto para presentar por Telegram, una pregunta por mensaje. No parafrasear.\n`;
  p += `> GENERADO por build.js desde banco/preguntas.json. No editar a mano.\n\n`;
  p += `**Modalidad:** ${examen.meta.modalidad} · **Curso:** ${examen.meta.curso} · **Profesor:** ${examen.meta.profesor}\n\n`;
  p += `**Consigna:** ${examen.consigna}\n\n---\n\n`;
  preguntas.forEach(q => {
    p += `### Pregunta ${q.n} — ${q.tema}\n\n${q.texto}\n\n`;
    LETRAS.forEach(L => { p += `- **${L})** ${q.opciones[L]}\n`; });
    p += "\n";
  });
  p += `---\n\n## Coloquio individual\n\n${EXAM.coloquio.intro}\n\n`;
  p += `### ${EXAM.coloquio.casoTitulo}\n\n${EXAM.coloquio.caso}\n\n`;
  (EXAM.coloquio.consignas || []).forEach(c => { p += `**Consigna ${c.n}.** ${c.texto}\n\n`; });
  p += `### Criterios de evaluación del coloquio\n\n`;
  (EXAM.coloquio.criterios || []).forEach(c => { p += `- ${c}\n`; });

  const cadena = preguntas.map(q => claveDe(q.id)).join("");
  let c = `# Clave de corrección — ${examen.titulo} (PRIVADA)\n\n`;
  c += `> **No publicar.** No está en el repo público ni en GitHub Pages.\n`;
  c += `> Propuesta del agente: el profesor debe confirmarla antes de calificar.\n`;
  c += `> GENERADO por build.js desde banco/clave.json. No editar a mano.\n\n`;
  c += `Cadena para pegar en la página (pestaña *Corrección* → «Cargar clave»):\n\n\`\`\`\n${cadena}\n\`\`\`\n\n`;
  c += `| # | Resp | Id | Tema |\n|---|---|---|---|\n`;
  preguntas.forEach(q => { c += `| ${q.n} | **${claveDe(q.id)}** | ${q.id} | ${q.tema} |\n`; });
  c += `\n**Escala:** nota = (correctas / ${preguntas.length}) × 10, con un decimal.\n\n`;
  c += `**Coloquio:** rúbrica de ${(EXAM.coloquio.criterios || []).length} criterios × 0-3 puntos.\n`;

  fs.mkdirSync(path.join(SKILL, "references"), { recursive: true });
  fs.writeFileSync(path.join(SKILL, "references", "preguntas.md"), p);
  fs.writeFileSync(path.join(SKILL, "references", "clave.md"), c);
  console.log(`✓ skill: references/preguntas.md + references/clave.md (clave: ${cadena})`);
} else if (SKILL && !hayClave) {
  console.error("! No existe banco/clave.json: se generó solo la web, sin clave.");
}
