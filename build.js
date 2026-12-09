#!/usr/bin/env node
/* ============================================================
   Build del examen final 2026
   ------------------------------------------------------------
   Fuentes (editar SOLO estas):
     banco/preguntas.json            preguntas sin respuestas, con tema/clases/referencia [PÚBLICO]
     banco/desarrollos.json          consignas de desarrollo, con tema/clases/referencia    [PÚBLICO]
     banco/clave.json                respuesta correcta + justificación                     [PRIVADO]
     banco/clave-desarrollos.json    respuestas modelo + baremo + rúbrica                   [PRIVADO]
     examenes/final2026.json         composición y configuración del examen                 [PÚBLICO]

   Salidas:
     final-2026/exam-data.js         app del alumno (SIN clave, SIN material docente)
     final-2026/docente-cifrado.json clave + rúbrica + baremo cifrados con la clave docente
                                     (AES-256-GCM, PBKDF2-SHA256) — solo cifrado, nunca en claro
     docente/docente.html            corrección local del profesor (PRIVADO, gitignore)
     <skill>/references/*.md         lo que lee el bot de Telegram (PRIVADO)

   Uso:
     node build.js --examen final2026 \
       --skill ~/.hermes/profiles/examenes/skills/examen-ir-mesa1 \
       --clave-docente '<clave del profesor>'
   La clave docente NO se guarda en el repo: se pasa por parámetro (o IR_DOCENTE_CLAVE).
   ============================================================ */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const EXAMEN = arg("--examen", "final2026");
const SKILL = arg("--skill", "");
const PLANTILLA = arg("--plantilla", "herramientas/plantilla-docente.html");
const CLAVE_DOCENTE = arg("--clave-docente", process.env.IR_DOCENTE_CLAVE || "");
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
  if (!q.tema) errores.push(`${q.id}: sin tema evaluado`);
  if (!(q.referencia || []).length) errores.push(`${q.id}: sin referencia de estudio`);
});
const clavesPreguntas = Object.assign({}, clave.banco || {}, clave.final2026 || {});
examen.preguntas.forEach(id => {
  if (!porId.has(id)) errores.push(`el examen referencia un id inexistente: ${id}`);
  if (!clavesPreguntas[id]) errores.push(`falta la respuesta correcta de ${id} en banco/clave.json`);
});
const desPorId = new Map(desarrollos.map(d => [d.id, d]));
examen.desarrollos.forEach(id => {
  if (!desPorId.has(id)) errores.push(`desarrollo inexistente: ${id}`);
  else if (!(desPorId.get(id).referencia || []).length) errores.push(`${id}: sin referencia de estudio`);
});
(examen.casos || []).forEach(c => { if (!c.texto) errores.push(`${c.id}: caso sin texto`); });
if (errores.length) { console.error("✗ Build abortado:\n - " + errores.join("\n - ")); process.exit(1); }

/* ---------- resolución del examen ---------- */
const preguntas = examen.preguntas.map((id, i) => {
  const q = porId.get(id);
  return { n: i + 1, id: q.id, caso: q.caso, microcaso: !!q.microcaso,
           tema: q.tema, clases: q.clases, referencia: q.referencia,
           texto: q.texto, opciones: q.opciones };
});
const desExamen = examen.desarrollos.map((id) => {
  const d = desPorId.get(id);
  return { id: d.id, titulo: d.titulo, tema: d.tema, clases: d.clases, referencia: d.referencia, consigna: d.consigna };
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
const prohibidos = [cadenaClave, '"correcta":', '"justificacion":', '"baremo":', '"rubricaB":', '"modelos":', '"clave":'];
const fugas = prohibidos.filter(t => out.includes(t));
if (fugas.length) {
  console.error(`✗ ABORTADO: la salida pública contiene material docente: ${fugas.join(", ")}`);
  process.exit(1);
}
console.log(`✓ final-2026/exam-data.js (${preguntas.length} preguntas con referencia, ${desExamen.length} desarrollos, ${EXAM.casos.length} casos)`);

/* ---------- versionado de assets (evita que el navegador sirva JS viejo) ---------- */
const huella = crypto.createHash("sha256")
  .update(fs.readFileSync("final-2026/exam-data.js"))
  .update(fs.readFileSync("final-2026/app.js"))
  .update(fs.readFileSync("final-2026/styles.css"))
  .digest("hex").slice(0, 10);
const rutaIndex = "final-2026/index.html";
if (fs.existsSync(rutaIndex)) {
  const antes = fs.readFileSync(rutaIndex, "utf8");
  const despues = antes.replace(/((?:app|exam-data)\.js|styles\.css)\?v=[A-Za-z0-9._-]*/g, "$1?v=" + huella);
  if (despues !== antes) fs.writeFileSync(rutaIndex, despues);
  console.log(`✓ final-2026/index.html versionado (v=${huella})`);
}

/* ---------- material docente (objeto común) ---------- */
const DOCENTE = {
  examen: { id: EXAM.examenId, titulo: EXAM.titulo, meta: EXAM.meta, config: EXAM.config, puntaje: EXAM.puntaje },
  casos: EXAM.casos, preguntas, desarrollos: desExamen,
  clave: Object.fromEntries(examen.preguntas.map(id => [id, clavesPreguntas[id]])),
  cadenaClave, rubricaB: claveDes.rubricaB, baremo: claveDes.baremo, modelos: claveDes.modelos
};

/* ---------- salida 2: docente/docente.html (PRIVADO) ---------- */
if (fs.existsSync(PLANTILLA)) {
  const html = fs.readFileSync(PLANTILLA, "utf8").replace("/*__DOCENTE_JSON__*/null", JSON.stringify(DOCENTE));
  fs.mkdirSync("docente", { recursive: true });
  fs.writeFileSync("docente/docente.html", html);
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  inline.forEach((src, i) => {
    try { new Function(src); }
    catch (e) { console.error(`✗ ABORTADO: error de sintaxis en el script inline #${i + 1} de docente.html: ${e.message}`); process.exit(1); }
  });
  console.log(`✓ docente/docente.html (PRIVADO — clave ${cadenaClave}, ${inline.length} scripts verificados)`);
} else {
  console.error(`! No encontré la plantilla ${PLANTILLA}: no generé la app docente.`);
}

/* ---------- salida 3: clave docente cifrada para la app publicada ---------- */
if (!CLAVE_DOCENTE) {
  console.error("! Sin --clave-docente (o IR_DOCENTE_CLAVE): no generé la clave cifrada del modo docente.");
} else {
  const plano = JSON.stringify({
    clave: DOCENTE.clave, cadenaClave, rubricaB: claveDes.rubricaB, baremo: claveDes.baremo,
    modelos: claveDes.modelos, puntaje: EXAM.puntaje, aprobacion: EXAM.config.puntaje_aprobacion
  });
  const rutaCif = "final-2026/docente-cifrado.json";
  let salt, iv;
  if (fs.existsSync(rutaCif)) {
    try { const prev = leer(rutaCif); salt = Buffer.from(prev.salt, "base64"); iv = Buffer.from(prev.iv, "base64"); } catch (e) {}
  }
  if (!salt || salt.length !== 16) salt = crypto.randomBytes(16);
  if (!iv || iv.length !== 12) iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(CLAVE_DOCENTE, salt, 210000, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plano, "utf8"), cipher.final()]);
  const blob = {
    v: 1, kdf: "PBKDF2-SHA256", iter: 210000, cifrado: "AES-256-GCM",
    salt: salt.toString("base64"), iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"), ct: ct.toString("base64")
  };
  const jsonBlob = JSON.stringify(blob, null, 2) + "\n";
  if (jsonBlob.includes(cadenaClave)) {
    console.error("✗ ABORTADO: la clave quedó en claro dentro del archivo cifrado.");
    process.exit(1);
  }
  fs.writeFileSync(rutaCif, jsonBlob);
  console.log(`✓ final-2026/docente-cifrado.json (${jsonBlob.length} bytes, AES-256-GCM; el texto plano no está en el repo)`);
}

/* ---------- salida 4: referencias de la skill del bot ---------- */
if (SKILL) {
  const refTxt = (item) => (item.referencia || []).map(r => `[${r.texto}](${r.url})`).join(" · ");
  let p = `# ${EXAM.titulo} — preguntas para tomar por Telegram\n\n`;
  p += `> Texto exacto, una pregunta por mensaje. No parafrasear. GENERADO por build.js.\n`;
  p += `> Cada ítem lleva **Tema evaluado**, **Clase(s)** y **Referencia de estudio**: mandalos\n`;
  p += `> arriba del enunciado (en toma cerrada, la referencia va como texto y el enlace recién al entregar).\n\n`;
  p += `**Modalidad:** ${EXAM.config.duracion_min} min · **Aprobación:** ${EXAM.config.puntaje_aprobacion} puntos\n\n`;
  p += `**Consigna general:** ${EXAM.consigna}\n\n`;
  p += `## Casos\n\n`;
  EXAM.casos.forEach(c => { p += `### ${c.titulo}\n\n${c.texto}\n\n`; });
  p += `## Parte A · Opción múltiple (${EXAM.puntaje.parteA_por_acierto} por acierto)\n\n`;
  preguntas.forEach(q => {
    const caso = EXAM.casos.filter(c => c.id === q.caso)[0];
    p += `### ${q.id}${q.microcaso ? " (microcaso independiente)" : (caso ? ` — caso: ${caso.titulo}` : "")}\n\n`;
    p += `**Tema evaluado:** ${q.tema} · **Clase(s):** ${q.clases}\n\n`;
    p += `**Referencia de estudio:** ${refTxt(q)}\n\n`;
    p += `${q.texto}\n\n`;
    LETRAS.forEach(L => { p += `- **${L})** ${q.opciones[L]}\n`; });
    p += "\n";
  });
  p += `## Parte B · Desarrollo (${EXAM.puntaje.parteB_por_consigna} por consigna)\n\n${EXAM.parteBIntro}\n\n`;
  desExamen.forEach(d => {
    p += `### ${d.titulo}\n\n**Tema evaluado:** ${d.tema} · **Clase(s):** ${d.clases}\n\n`;
    p += `**Referencia de estudio:** ${refTxt(d)}\n\n${d.consigna}\n\n`;
  });
  if ((EXAM.config.politica_ia || "").trim()) {
    p += `## Política de uso de IA\n\n${EXAM.config.politica_ia}\n`;
  }

  let c = `# Clave y rúbrica — ${EXAM.titulo} (PRIVADA)\n\n`;
  c += `> **No publicar.** No está en el repo público ni en GitHub Pages.\n`;
  c += `> GENERADO por build.js desde banco/clave.json. No editar a mano.\n\n`;
  c += `## Clave docente de la app publicada\n\n`;
  c += `El resumen, la confirmación de entrega y el panel de corrección de la app piden la clave\n`;
  c += `docente (\`--clave-docente\`). La clave está cifrada en \`final-2026/docente-cifrado.json\`\n`;
  c += `(AES-256-GCM + PBKDF2-SHA256, 210000 iteraciones): **no se guarda en claro en el repo**.\n`;
  c += `No la compartas con los alumnos.\n\n`;
  c += `## Cadena de respuestas\n\n\`\`\`\n${cadenaClave}\n\`\`\`\n\n`;
  c += `| # | Ítem | Resp | Tema | Clase(s) | Justificación |\n|---|---|---|---|---|---|\n`;
  preguntas.forEach(q => {
    const k = clavesPreguntas[q.id];
    c += `| ${q.n} | ${q.id} | **${k.letra}** | ${k.tema || q.tema} | ${q.clases} | ${k.justificacion || ""} |\n`;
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
  console.log("✓ skill: references/preguntas.md (con tema/clase/referencia) + references/clave.md");
}
