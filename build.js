#!/usr/bin/env node
/* ============================================================
   Build del examen final 2026
   ------------------------------------------------------------
   Fuentes (editar SOLO estas):
     banco/preguntas.json            preguntas sin respuestas            [PÚBLICO]
     banco/desarrollos.json          consignas de desarrollo             [PÚBLICO]
     banco/clave.json                respuesta correcta + justificación  [PRIVADO]
     banco/clave-desarrollos.json    respuestas modelo + baremo + rúbrica [PRIVADO]
     examenes/final2026.json         composición del examen              [PÚBLICO]

   Salidas:
     final-2026/exam-data.js         lo consume la app del alumno (SIN clave)
     docente/docente.html            corrección del profesor (PRIVADO, gitignore)
     <skill>/references/*.md         lo que lee el bot de Telegram (PRIVADO)

   Uso:
     node build.js --examen final2026 \
       --skill ~/.hermes/profiles/examenes/skills/examen-ir-mesa1 \
       --plantilla herramientas/plantilla-docente.html
   ============================================================ */
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const EXAMEN = arg("--examen", "final2026");
const SKILL = arg("--skill", "");
const PLANTILLA = arg("--plantilla", "herramientas/plantilla-docente.html");
const LETRAS = ["A", "B", "C", "D"];

const leer = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const banco = leer("banco/preguntas.json");
const desarrollos = leer("banco/desarrollos.json");
const examen = leer(path.join("examenes", `${EXAMEN}.json`));
const clave = leer("banco/clave.json");
const claveDes = leer("banco/clave-desarrollos.json");

/* ---------- validaciones ---------- */
const errores = [];
const porId = new Map();
banco.forEach(q => {
  if (porId.has(q.id)) errores.push(`id duplicado: ${q.id}`);
  porId.set(q.id, q);
  const faltan = LETRAS.filter(L => !(q.opciones || {})[L]);
  if (faltan.length) errores.push(`${q.id}: faltan opciones ${faltan.join(",")}`);
  if (!q.texto) errores.push(`${q.id}: sin enunciado`);
  if (q.correcta || q.respuesta) errores.push(`${q.id}: la respuesta correcta no va en banco/preguntas.json`);
});
const clavesPreguntas = Object.assign({}, clave.banco || {}, clave.final2026 || {});
examen.preguntas.forEach(id => {
  if (!porId.has(id)) errores.push(`el examen referencia un id inexistente: ${id}`);
  if (!clavesPreguntas[id]) errores.push(`falta la respuesta correcta de ${id} en banco/clave.json`);
});
const desPorId = new Map(desarrollos.map(d => [d.id, d]));
examen.desarrollos.forEach(id => { if (!desPorId.has(id)) errores.push(`desarrollo inexistente: ${id}`); });
(examen.casos || []).forEach(c => { if (!c.texto) errores.push(`${c.id}: caso sin texto`); });
if (errores.length) { console.error("✗ Build abortado:\n - " + errores.join("\n - ")); process.exit(1); }

/* ---------- resolución del examen ---------- */
const preguntas = examen.preguntas.map((id, i) => {
  const q = porId.get(id);
  return { n: i + 1, id: q.id, caso: q.caso, microcaso: !!q.microcaso, tema: q.tema, texto: q.texto, opciones: q.opciones };
});
const desExamen = examen.desarrollos.map((id) => {
  const d = desPorId.get(id);
  return { id: d.id, titulo: d.titulo, consigna: d.consigna };
});
const EXAM = {
  examenId: examen.id, titulo: examen.titulo, meta: examen.meta, config: examen.config,
  consigna: examen.consigna, parteBIntro: examen.parteBIntro,
  casos: examen.casos, preguntas, desarrollos: desExamen, puntaje: examen.puntaje
};

/* ---------- salida 1: final-2026/exam-data.js (SIN clave) ---------- */
const out = `/* ============================================================\n` +
  `   GENERADO AUTOMÁTICAMENTE por build.js — NO EDITAR A MANO.\n` +
  `   Fuente: banco/preguntas.json + banco/desarrollos.json + examenes/${examen.id}.json\n` +
  `   Este archivo NO contiene la clave de respuestas ni el baremo docente.\n` +
  `   ============================================================ */\n\n` +
  `const EXAM = ${JSON.stringify(EXAM, null, 2)};\n\n` +
  `if (typeof module !== "undefined") { module.exports = EXAM; }\n`;
fs.mkdirSync("final-2026", { recursive: true });
fs.writeFileSync("final-2026/exam-data.js", out);

/* ---------- verificación anti-fuga ---------- */
const cadenaClave = examen.preguntas.map(id => clavesPreguntas[id].letra).join("");
// Chequeo preciso: no alcanza con buscar palabras sueltas ("modelo en V" es contenido legítimo).
const prohibidos = [cadenaClave, '"correcta":', '"justificacion":', '"baremo":', '"rubricaB":', '"modelos":', '"clave":'];
const fugas = prohibidos.filter(t => out.includes(t));
if (fugas.length) {
  console.error(`✗ ABORTADO: la salida pública contiene material docente: ${fugas.join(", ")}`);
  process.exit(1);
}
console.log(`✓ final-2026/exam-data.js (${preguntas.length} preguntas, ${desExamen.length} desarrollos, ${EXAM.casos.length} casos)`);

/* ---------- salida 2: docente/docente.html (PRIVADO) ---------- */
if (fs.existsSync(PLANTILLA)) {
  const DOCENTE = {
    examen: { id: EXAM.examenId, titulo: EXAM.titulo, meta: EXAM.meta, config: EXAM.config, puntaje: EXAM.puntaje },
    casos: EXAM.casos, preguntas, desarrollos: desExamen,
    clave: Object.fromEntries(examen.preguntas.map(id => [id, clavesPreguntas[id]])),
    cadenaClave, rubricaB: claveDes.rubricaB, baremo: claveDes.baremo, modelos: claveDes.modelos
  };
  const html = fs.readFileSync(PLANTILLA, "utf8").replace("/*__DOCENTE_JSON__*/null", JSON.stringify(DOCENTE));
  fs.mkdirSync("docente", { recursive: true });
  fs.writeFileSync("docente/docente.html", html);
  // chequeo de sintaxis de los <script> inline: un error de comillas deja la página en blanco sin avisar
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  inline.forEach((src, i) => {
    try { new Function(src); }
    catch (e) { console.error(`✗ ABORTADO: error de sintaxis en el script inline #${i + 1} de docente.html: ${e.message}`); process.exit(1); }
  });
  console.log(`✓ docente/docente.html (PRIVADO — clave ${cadenaClave}, ${inline.length} scripts verificados)`);
} else {
  console.error(`! No encontré la plantilla ${PLANTILLA}: no generé la app docente.`);
}

/* ---------- salida 3: referencias de la skill del bot ---------- */
if (SKILL) {
  let p = `# ${EXAM.titulo} — preguntas para tomar por Telegram\n\n`;
  p += `> Texto exacto, una pregunta por mensaje. No parafrasear. GENERADO por build.js.\n`;
  p += `> Los casos se muestran con sus ítems; A07, A10 y A12 son microcasos independientes.\n\n`;
  p += `**Modalidad:** ${EXAM.config.duracion_min} min · **Aprobación:** ${EXAM.config.puntaje_aprobacion} puntos\n\n`;
  p += `**Consigna general:** ${EXAM.consigna}\n\n`;
  p += `## Casos\n\n`;
  EXAM.casos.forEach(c => { p += `### ${c.titulo}\n\n${c.texto}\n\n`; });
  p += `## Parte A · Opción múltiple (${EXAM.puntaje.parteA_por_acierto} por acierto)\n\n`;
  preguntas.forEach(q => {
    const caso = EXAM.casos.filter(c => c.id === q.caso)[0];
    p += `### ${q.id}${q.microcaso ? " (microcaso independiente)" : (caso ? ` — caso: ${caso.titulo}` : "")}\n\n${q.texto}\n\n`;
    LETRAS.forEach(L => { p += `- **${L})** ${q.opciones[L]}\n`; });
    p += "\n";
  });
  p += `## Parte B · Desarrollo (${EXAM.puntaje.parteB_por_consigna} por consigna)\n\n${EXAM.parteBIntro}\n\n`;
  desExamen.forEach(d => { p += `### ${d.titulo}\n\n${d.consigna}\n\n`; });
  p += `## Política de uso de IA\n\n${EXAM.config.politica_ia}\n`;

  let c = `# Clave y rúbrica — ${EXAM.titulo} (PRIVADA)\n\n`;
  c += `> **No publicar.** No está en el repo público ni en GitHub Pages.\n`;
  c += `> GENERADO por build.js desde banco/clave.json. No editar a mano.\n\n`;
  c += `## Cadena de respuestas (para la app docente)\n\n\`\`\`\n${cadenaClave}\n\`\`\`\n\n`;
  c += `| # | Ítem | Resp | Tema | Justificación |\n|---|---|---|---|---|\n`;
  preguntas.forEach(q => {
    const k = clavesPreguntas[q.id];
    c += `| ${q.n} | ${q.id} | **${k.letra}** | ${k.tema || ""} | ${k.justificacion || ""} |\n`;
  });
  c += `\n## Baremo\n\n${claveDes.baremo}\n\n`;
  c += `## Rúbrica de la Parte B (3 criterios por consigna; 0,40 completo · 0,20 parcial · 0 incompleto)\n\n`;
  c += `| Consigna | Criterio 1 | Criterio 2 | Criterio 3 |\n|---|---|---|---|\n`;
  Object.keys(claveDes.rubricaB).forEach(k => { c += `| ${k} | ${claveDes.rubricaB[k].join(" | ")} |\n`; });
  c += `\n## Respuestas modelo de los desarrollos del banco\n\n`;
  Object.keys(claveDes.modelos).forEach(k => { c += `### ${k}\n\n${claveDes.modelos[k]}\n\n`; });
  c += `\n## Puntaje\n\n- Parte A: ${EXAM.puntaje.parteA_total} puntos (${EXAM.puntaje.parteA_por_acierto} por acierto).\n`;
  c += `- Parte B: ${EXAM.puntaje.parteB_total} puntos (${EXAM.puntaje.parteB_por_consigna} por consigna).\n`;
  c += `- Aprobación: ${EXAM.config.puntaje_aprobacion} puntos.\n`;

  fs.mkdirSync(path.join(SKILL, "references"), { recursive: true });
  fs.writeFileSync(path.join(SKILL, "references", "preguntas.md"), p);
  fs.writeFileSync(path.join(SKILL, "references", "clave.md"), c);
  console.log("✓ skill: references/preguntas.md + references/clave.md");
}
