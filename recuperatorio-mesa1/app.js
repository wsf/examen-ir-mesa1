/* ============================================================
   Ingeniería de Requerimientos — Examen Final Mesa 1
   Lógica de la aplicación (alumno + corrección del profesor)
   ============================================================ */
(() => {
  "use strict";

  const LS_ENTREGA = "ir-mesa1:entrega";
  const LS_CLAVE   = "ir-mesa1:clave";
  const LS_RESULT  = "ir-mesa1:resultados";
  const N = EXAM.preguntas.length;

  /* ---------- utilidades ---------- */
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function b64encode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach(b => bin += String.fromCharCode(b));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64decode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const letras = ["A", "B", "C", "D"];

  /* ---------- estado ---------- */
  let st = load(LS_ENTREGA, null) || {
    alumno: { nombre: "", legajo: "", fecha: new Date().toISOString().slice(0, 10) },
    respuestas: {},
    coloquio: {},
    inicio: Date.now()
  };
  let clave = load(LS_CLAVE, null) || Array(N).fill("");
  if (typeof clave === "string") clave = Array.from({ length: N }, (_, i) => clave[i] || "");
  let resultados = load(LS_RESULT, []);
  let selIdx = -1;

  /* ---------- cabecera / info ---------- */
  function pintarMeta() {
    const m = EXAM.meta;
    $("#metaSub").textContent = `${m.institucion} · ${m.carrera}`;
    const items = [
      ["Asignatura", m.asignatura], ["Examen", m.examen], ["Curso", m.curso],
      ["Profesor", m.profesor], ["Sede", m.sede], ["Turno", m.turno],
      ["Fecha", m.fecha], ["Tiempo de resolución", m.tiempo], ["Modalidad", m.modalidad]
    ];
    $("#metaGrid").innerHTML = items.map(([k, v]) => `<span><b>${esc(k)}:</b> ${esc(v)}</span>`).join("");
    $("#consignaTxt").textContent = EXAM.consigna;
    $("#raList").innerHTML = EXAM.resultados.map(r => `<li><b>${esc(r.id)}.</b> ${esc(r.texto)}</li>`).join("");
    $("#unidadesTxt").textContent = EXAM.unidades;
    $("#coloquioIntro").textContent = EXAM.coloquio.intro;
    $("#casoTitulo").textContent = EXAM.coloquio.casoTitulo;
    $("#casoTxt").textContent = EXAM.coloquio.caso;
    $("#criteriosList").innerHTML = EXAM.coloquio.criterios.map(c => `<li>${esc(c)}</li>`).join("");
  }

  /* ---------- preguntas ---------- */
  function pintarPreguntas() {
    $("#preguntas").innerHTML = EXAM.preguntas.map(q => `
      <div class="q" id="q${q.n}" data-n="${q.n}">
        <div class="qhead">
          <span class="num">${q.n}.</span>
          <span class="qtext">${esc(q.texto)}</span>
        </div>
        <div style="margin:6px 0 0 36px"><span class="badge tema">${esc(q.tema)}</span></div>
        <div class="opts">
          ${letras.map(L => `
            <label class="opt" data-n="${q.n}" data-l="${L}">
              <input type="radio" name="q${q.n}" value="${L}">
              <span class="letter">${L})</span>
              <span>${esc(q.opciones[L])}</span>
            </label>`).join("")}
        </div>
      </div>`).join("");

    $$(".opt").forEach(lbl => {
      const n = +lbl.dataset.n, L = lbl.dataset.l;
      const inp = $("input", lbl);
      inp.addEventListener("change", () => {
        st.respuestas[n] = L;
        persistir(); marcar(n); progreso();
      });
    });

    // restaurar
    Object.entries(st.respuestas).forEach(([n, L]) => {
      const inp = $(`input[name="q${n}"][value="${L}"]`);
      if (inp) { inp.checked = true; marcar(+n); }
    });
    progreso();
  }

  function marcar(n) {
    const box = $(`#q${n}`); if (!box) return;
    const L = st.respuestas[n];
    $$(".opt", box).forEach(o => {
      const on = o.dataset.l === L;
      o.classList.toggle("sel", on);
      $("input", o).checked = on;
    });
    box.classList.toggle("answered", !!L);
    box.classList.remove("unanswered-flag");
  }

  function progreso() {
    const c = Object.keys(st.respuestas).length;
    $("#progTxt").textContent = `${c} / ${N} respondidas`;
    $("#progBar").style.width = (c / N * 100) + "%";
  }

  /* ---------- coloquio ---------- */
  function pintarColoquio() {
    $("#consignasColoquio").innerHTML = EXAM.coloquio.consignas.map(c => `
      <h3>Consigna ${c.n}</h3>
      <p class="hint" style="margin-top:-4px">${esc(c.texto)}</p>
      <textarea data-c="${c.n}" placeholder="Desarrollá tu respuesta…"></textarea>
    `).join("");
    $$("#consignasColoquio textarea").forEach(t => {
      const k = t.dataset.c;
      t.value = st.coloquio[k] || "";
      t.addEventListener("input", () => { st.coloquio[k] = t.value; persistir(); });
    });
  }

  /* ---------- persistencia / timer ---------- */
  function persistir() {
    st.alumno = {
      nombre: $("#alumnoNombre").value.trim(),
      legajo: $("#alumnoLegajo").value.trim(),
      fecha: $("#alumnoFecha").value
    };
    save(LS_ENTREGA, st);
  }
  function pintarDatos() {
    $("#alumnoNombre").value = st.alumno.nombre || "";
    $("#alumnoLegajo").value = st.alumno.legajo || "";
    $("#alumnoFecha").value = st.alumno.fecha || new Date().toISOString().slice(0, 10);
    ["alumnoNombre", "alumnoLegajo", "alumnoFecha"].forEach(id => $("#" + id).addEventListener("change", persistir));
  }
  setInterval(() => {
    const s = Math.floor((Date.now() - (st.inicio || Date.now())) / 1000);
    $("#clock").textContent = "⏱ " + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }, 1000);

  /* ---------- entrega ---------- */
  function armarPayload() {
    persistir();
    const faltan = EXAM.preguntas.map(q => q.n).filter(n => !st.respuestas[n]);
    return {
      v: 1,
      examen: "IR-FINAL-MESA1",
      alumno: st.alumno,
      respuestas: st.respuestas,
      coloquio: st.coloquio,
      faltantes: faltan,
      entregado: new Date().toISOString()
    };
  }

  function generar() {
    const p = armarPayload();
    if (p.faltantes.length) {
      const ok = confirm(`Faltan ${p.faltantes.length} pregunta(s) sin responder: ${p.faltantes.join(", ")}.\n\n¿Generar la entrega igual?`);
      if (!ok) { p.faltantes.forEach(n => $(`#q${n}`)?.classList.add("unanswered-flag")); $(`#q${p.faltantes[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    }
    const json = JSON.stringify(p);
    const code = "IR1-" + b64encode(json);
    $("#entregaBox").classList.remove("hidden");
    $("#entregaQuien").textContent = p.alumno.nombre || "(sin nombre)";
    $("#entregaResumen").textContent =
      `Legajo: ${p.alumno.legajo || "—"} · Fecha: ${p.alumno.fecha || "—"} · ` +
      `Respondidas: ${N - p.faltantes.length}/${N} · Coloquio: ${Object.values(p.coloquio).filter(t => t && t.trim()).length}/3 consignas escritas`;
    $("#entregaCode").textContent = code;
    $("#btnDescargar").disabled = false;
    $("#btnDescargar").dataset.json = json;
    $("#btnDescargar").dataset.nombre = `entrega-IR-mesa1-${(p.alumno.nombre || "alumno").replace(/[^\w]+/g, "_")}.json`;
    $("#btnCopiar").dataset.code = code;
    $("#entregaBox").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- clave del profesor ---------- */
  function pintarKeyGrid() {
    $("#keyGrid").innerHTML = EXAM.preguntas.map(q => `
      <div class="keycell">
        <span>${q.n}</span>
        <select data-k="${q.n}">
          <option value="">—</option>
          ${letras.map(L => `<option value="${L}">${L}</option>`).join("")}
        </select>
      </div>`).join("");
    $$("#keyGrid select").forEach(s => {
      const k = +s.dataset.k;
      s.value = clave[k - 1] || "";
      s.addEventListener("change", () => { clave[k - 1] = s.value || ""; guardarClave(); });
    });
  }
  function guardarClave() {
    save(LS_CLAVE, clave);
    const filled = clave.filter(Boolean).length;
    const completa = filled === N;
    const box = $("#keyStatus");
    box.className = "note " + (completa ? "ok" : "warn");
    box.textContent = completa ? `Clave cargada: ${clave.join("")}` : `Clave incompleta (${filled}/${N} definidas).`;
  }
  function aplicarClavePegada() {
    const raw = $("#keyPaste").value.toUpperCase().replace(/[^ABCD]/g, "");
    if (raw.length !== N) { alert(`La clave debe tener exactamente ${N} letras (A-D). Recibí ${raw.length}.`); return; }
    clave = raw.split("");
    $$("#keyGrid select").forEach((s, i) => s.value = raw[i]);
    guardarClave();
    $("#keyPaste").value = "";
  }

  /* ---------- corrección ---------- */
  function parseEntrega(txt) {
    txt = (txt || "").trim();
    if (!txt) throw new Error("Pegá un código de entrega o un JSON.");
    let obj = null;
    const m = txt.match(/IR1-([A-Za-z0-9\-_]+)/);
    if (m) {
      try { obj = JSON.parse(b64decode(m[1])); } catch (e) { throw new Error("El código de entrega está dañado o incompleto."); }
    } else {
      try { obj = JSON.parse(txt); } catch (e) { throw new Error("No pude interpretarlo: ni código IR1-… ni JSON válido."); }
    }
    if (!obj || typeof obj !== "object" || !obj.respuestas) throw new Error("El contenido no tiene respuestas.");
    return obj;
  }

  function corregir() {
    let ent;
    try { ent = parseEntrega($("#entregaInput").value); }
    catch (e) { $("#resBox").innerHTML = `<div class="note bad">${esc(e.message)}</div>`; return; }

    const k = clave.join("");
    if (k.length !== N || /[^ABCD]/.test(k)) { $("#resBox").innerHTML = `<div class="note warn">Cargá primero la clave completa (${N} respuestas) en el paso 1.</div>`; return; }

    const detalle = EXAM.preguntas.map(q => {
      const alumno = (ent.respuestas[q.n] || ent.respuestas[String(q.n)] || "").toUpperCase();
      const correcta = k[q.n - 1];
      return { n: q.n, tema: q.tema, alumno: alumno || "—", correcta, ok: alumno === correcta };
    });
    const bien = detalle.filter(d => d.ok).length;
    const nota = (bien / N * 10).toFixed(1);

    const reg = {
      alumno: ent.alumno || {},
      bien, total: N, nota,
      faltantes: ent.faltantes || [],
      coloquio: ent.coloquio || {},
      entregado: ent.entregado || "",
      detalle,
      rubrica: null
    };
    resultados.push(reg);
    selIdx = resultados.length - 1;
    save(LS_RESULT, resultados);
    pintarResultado(reg, true);
    pintarTabla();
    pintarRubrica();
  }

  function pintarResultado(reg, conDetalle) {
    const nombre = reg.alumno.nombre || "(sin nombre)";
    const aprob = parseFloat(reg.nota) >= 6 ? "ok" : "bad";
    let html = `
      <div class="note ${aprob}">
        <b>${esc(nombre)}</b> — legajo ${esc(reg.alumno.legajo || "—")} — ${esc(reg.alumno.fecha || "s/f")}
      </div>
      <div class="score">
        <div><div class="big">${reg.bien}/${reg.total}</div><div class="lbl">Correctas</div></div>
        <div><div class="big">${reg.nota}</div><div class="lbl">Nota (0-10)</div></div>
        <div><div class="big">${Object.values(reg.coloquio).filter(t => t && String(t).trim()).length}/3</div><div class="lbl">Coloquio escrito</div></div>
      </div>`;
    if (conDetalle) {
      html += `<table class="res"><thead><tr><th>#</th><th>Tema</th><th class="c">Alumno</th><th class="c">Clave</th><th class="c">Resultado</th></tr></thead><tbody>`
        + reg.detalle.map(d => `<tr><td>${d.n}</td><td>${esc(d.tema)}</td><td class="c">${esc(d.alumno)}</td><td class="c">${d.correcta}</td>
            <td class="c" style="color:${d.ok ? "var(--ok)" : "var(--bad)"};font-weight:700">${d.ok ? "✓" : "✗"}</td></tr>`).join("")
        + `</tbody></table>`;
      const respuestasCol = EXAM.coloquio.consignas.map(c => {
        const t = reg.coloquio[c.n] || reg.coloquio[String(c.n)] || "";
        return `<h3>Coloquio ${c.n}</h3><div class="case">${t ? esc(t).replace(/\n/g, "<br>") : "<i>sin respuesta</i>"}</div>`;
      }).join("");
      html += `<h3>Respuestas del coloquio</h3>${respuestasCol}`;
    }
    $("#resBox").innerHTML = html;
  }

  function pintarTabla() {
    if (!resultados.length) { $("#tablaWrap").innerHTML = ""; $("#btnCsv").disabled = true; $("#btnMd").disabled = true; return; }
    $("#btnCsv").disabled = false; $("#btnMd").disabled = false;
    const rows = resultados.map((r, i) => {
      const rub = r.rubrica ? Object.values(r.rubrica).reduce((a, b) => a + (+b || 0), 0) : null;
      return `<tr data-i="${i}" style="${i === selIdx ? "outline:2px solid #bcd8ee" : ""};cursor:pointer">
        <td>${i + 1}</td>
        <td>${esc(r.alumno.nombre || "(sin nombre)")}</td>
        <td>${esc(r.alumno.legajo || "—")}</td>
        <td class="c">${r.bien}/${r.total}</td>
        <td class="c"><b>${r.nota}</b></td>
        <td class="c">${rub === null ? "—" : rub + "/" + (EXAM.coloquio.criterios.length * 3)}</td>
        <td class="c">${r.faltantes && r.faltantes.length ? "⚠ " + r.faltantes.length : "✓"}</td>
      </tr>`;
    }).join("");
    $("#tablaWrap").innerHTML = `<table class="res"><thead><tr>
        <th>#</th><th>Alumno</th><th>Legajo</th><th class="c">Correctas</th><th class="c">Nota</th><th class="c">Coloquio</th><th class="c">Completo</th>
      </tr></thead><tbody>${rows}</tbody></table>`;
    $$("#tablaWrap tbody tr").forEach(tr => tr.addEventListener("click", () => {
      selIdx = +tr.dataset.i; pintarResultado(resultados[selIdx], true); pintarTabla(); pintarRubrica();
    }));
  }

  /* ---------- rúbrica del coloquio ---------- */
  const NIVELES = ["—", "No alcanzado (0)", "En proceso (1)", "Alcanzado (2)", "Destacado (3)"];
  function pintarRubrica() {
    const r = resultados[selIdx];
    $("#rubricBox").innerHTML = EXAM.coloquio.criterios.map((c, i) => `
      <label>${esc(c)}
        <select data-r="${i}">
          ${NIVELES.map((n, v) => `<option value="${v}" ${r && r.rubrica && +r.rubrica[i] === v ? "selected" : ""}>${esc(n)}</option>`).join("")}
        </select>
      </label>`).join("");
    $("#rubricaStatus").textContent = r ? `Evaluando a: ${r.alumno.nombre || "(sin nombre)"}` : "Corregí una entrega para habilitar la rúbrica.";
  }
  function guardarRubrica() {
    if (!resultados[selIdx]) { alert("Primero corregí una entrega."); return; }
    const rub = {};
    $$("#rubricBox select").forEach(s => rub[s.dataset.r] = +s.value);
    resultados[selIdx].rubrica = rub;
    save(LS_RESULT, resultados);
    pintarTabla();
    $("#rubricaStatus").textContent = `✓ Guardado para ${resultados[selIdx].alumno.nombre || "(sin nombre)"}: ${Object.values(rub).reduce((a, b) => a + b, 0)} / ${EXAM.coloquio.criterios.length * 3} puntos.`;
  }

  /* ---------- exportaciones ---------- */
  function exportarCsv() {
    const head = ["#", "Alumno", "Legajo", "Fecha", "Correctas", "Total", "Nota", "Sin responder",
      ...EXAM.coloquio.criterios.map((c, i) => "Coloquio: " + c), "Coloquio total",
      ...EXAM.preguntas.map(q => "P" + q.n)];
    const lines = [head.map(csvCell).join(";")];
    resultados.forEach((r, i) => {
      const rub = r.rubrica || {};
      const tot = Object.values(rub).reduce((a, b) => a + (+b || 0), 0);
      const row = [i + 1, r.alumno.nombre || "", r.alumno.legajo || "", r.alumno.fecha || "", r.bien, r.total, r.nota,
        (r.faltantes || []).join(" "), ...EXAM.coloquio.criterios.map((c, k) => rub[k] != null ? rub[k] : ""),
        tot, ...r.detalle.map(d => d.alumno + (d.ok ? "" : "(" + d.correcta + ")"))];
      lines.push(row.map(csvCell).join(";"));
    });
    descargar("correccion-IR-mesa1.csv", "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
  }
  const csvCell = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;

  function exportarMd() {
    const k = clave.join("");
    let md = `# Ingeniería de Requerimientos — Examen Final Mesa 1\n\n`;
    md += `**Corrección** · ${resultados.length} entrega(s) · clave: \`${k}\`\n\n`;
    md += `| # | Alumno | Legajo | Correctas | Nota | Coloquio | Sin responder |\n|---|---|---|---|---|---|---|\n`;
    resultados.forEach((r, i) => {
      const rub = r.rubrica || {};
      const tot = Object.values(rub).reduce((a, b) => a + (+b || 0), 0);
      md += `| ${i + 1} | ${r.alumno.nombre || "(s/n)"} | ${r.alumno.legajo || "—"} | ${r.bien}/${r.total} | **${r.nota}** | ${tot}/${EXAM.coloquio.criterios.length * 3} | ${(r.faltantes || []).join(", ") || "—"} |\n`;
    });
    md += `\n## Detalle por alumno\n`;
    resultados.forEach((r, i) => {
      md += `\n### ${i + 1}. ${r.alumno.nombre || "(sin nombre)"} — ${r.nota}/10\n`;
      md += `\n| # | Resp. | Clave | ✓ |\n|---|---|---|---|\n`;
      md += r.detalle.map(d => `| ${d.n} | ${d.alumno} | ${d.correcta} | ${d.ok ? "✓" : "✗"} |`).join("\n") + "\n";
      const col = EXAM.coloquio.consignas.map(c => {
        const t = r.coloquio[c.n] || r.coloquio[String(c.n)] || "";
        return `\n**Coloquio ${c.n}.** ${EXAM.coloquio.consignas[c.n - 1].texto}\n\n> ${t ? t.replace(/\n/g, "\n> ") : "_sin respuesta_"}\n`;
      }).join("");
      md += col;
      if (r.rubrica) {
        md += `\n**Rúbrica del coloquio:** ` + EXAM.coloquio.criterios.map((c, k2) => `${c}: ${NIVELES[r.rubrica[k2] || 0]}`).join(" · ") + "\n";
      }
    });
    descargar("informe-correccion-IR-mesa1.md", md, "text/markdown;charset=utf-8");
  }

  /* ---------- tabs ---------- */
  function tab(name) {
    $$("nav.tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
    ["alumno", "profesor", "info"].forEach(t => $("#tab-" + t).classList.toggle("hidden", t !== name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- init ---------- */
  function init() {
    pintarMeta(); pintarDatos(); pintarPreguntas(); pintarColoquio();
    pintarKeyGrid(); guardarClave(); pintarTabla(); pintarRubrica();

    $$("nav.tabs button").forEach(b => b.addEventListener("click", () => tab(b.dataset.tab)));
    $("#btnGenerar").addEventListener("click", generar);
    $("#btnDescargar").addEventListener("click", e => descargar(e.target.dataset.nombre, e.target.dataset.json, "application/json"));
    $("#btnCopiar").addEventListener("click", e => {
      navigator.clipboard.writeText(e.target.dataset.code).then(
        () => { e.target.textContent = "✓ Copiado"; setTimeout(() => e.target.textContent = "Copiar código", 1500); },
        () => alert("Copiá el código manualmente (seleccioná el texto)."));
    });
    $("#btnImprimir").addEventListener("click", () => window.print());
    $("#btnLimpiar").addEventListener("click", () => {
      if (!confirm("¿Borrar todas las respuestas cargadas en este navegador?")) return;
      localStorage.removeItem(LS_ENTREGA);
      location.reload();
    });
    $("#btnKeyPaste").addEventListener("click", aplicarClavePegada);
    $("#btnKeyClear").addEventListener("click", () => {
      clave = ""; save(LS_CLAVE, clave);
      $$("#keyGrid select").forEach(s => s.value = ""); guardarClave();
    });
    $("#btnCorregir").addEventListener("click", corregir);
    $("#btnCsv").addEventListener("click", exportarCsv);
    $("#btnMd").addEventListener("click", exportarMd);
    $("#btnVaciarRes").addEventListener("click", () => {
      if (!confirm("¿Vaciar el listado de correcciones?")) return;
      resultados = []; selIdx = -1; save(LS_RESULT, resultados);
      $("#resBox").innerHTML = ""; pintarTabla(); pintarRubrica();
    });
    $("#btnGuardarRubrica").addEventListener("click", guardarRubrica);
    montarBloqueoPegado();
    var pk = document.getElementById("keyPaste");
    if (pk) pk.placeholder = "Pegá las " + N + " letras de la clave (A-D)";
    var hk = document.querySelector("#tab-profesor .hint");
    if (hk) hk.innerHTML = hk.innerHTML.replace(/\d+ letras/, N + " letras");
    var en = document.getElementById("escalaN");
    if (en) en.textContent = N;
  }


  /* ===== bloqueo de pegado: aviso rojo + clave del profesor para habilitarlo ===== */
  var PEGADO_OK = false;
  var CLAVE_PEGADO_HASH = "22458e85";
  var CAMPOS_LIBRES = ["claveDocente", "keyPaste", "clavePegado"];

  function hashPegado(t) {
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
    return ("0000000" + h.toString(16)).slice(-8);
  }

  function montarBloqueoPegado() {
    var aviso = document.createElement("div");
    aviso.id = "avisoPegado";
    aviso.setAttribute("role", "alert");
    aviso.style.cssText = "display:none;position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;" +
      "background:#8c1c2b;color:#fff;padding:14px 18px;border-radius:10px;max-width:560px;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.35);font:15px/1.45 system-ui,-apple-system,sans-serif";
    aviso.innerHTML = "<b>\uD83D\uDEAB No se puede pegar texto.</b><br>En esta instancia las respuestas se escriben a mano.<br><span style='font-size:.9em;opacity:.9'>Solo se saca con la clave del profesor.</span>" +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="clavePegado" type="password" placeholder="Clave del profesor" ' +
      'style="flex:1;min-width:180px;padding:7px 9px;border-radius:6px;border:0;font:inherit;color:#222">' +
      '<button id="btnClavePegado" type="button" style="padding:7px 12px;border:0;border-radius:6px;background:#fff;' +
      'color:#8c1c2b;font-weight:600;cursor:pointer">Habilitar pegado</button>' +
      '</div><div id="msgPegado" style="margin-top:8px;font-size:.9em"></div>';
    document.body.appendChild(aviso);
    /* si ya intentó pegar antes, el aviso sigue puesto hasta que entre la clave */
    try { if (localStorage.getItem("pegadoAviso") === "1") mostrar(); } catch (e) {}

    function mostrar() {
      try { localStorage.setItem("pegadoAviso", "1"); } catch (e) {}
      aviso.style.display = "block";
      var m = document.getElementById("msgPegado");
      if (m) m.textContent = "";
      var c = document.getElementById("clavePegado");
      if (c) { c.value = ""; c.focus(); }
    }
    document.getElementById("clavePegado").addEventListener("keydown", function (e) {
      if (e.key === "Enter") document.getElementById("btnClavePegado").click();
    });
    document.getElementById("btnClavePegado").addEventListener("click", function () {
      var v = document.getElementById("clavePegado").value;
      if (hashPegado(v) === CLAVE_PEGADO_HASH) {
        PEGADO_OK = true;
        try { localStorage.removeItem("pegadoAviso"); } catch (e) {}
        aviso.style.display = "none";
      } else {
        document.getElementById("msgPegado").textContent = "Clave incorrecta.";
      }
    });

    document.addEventListener("paste", function (ev) {
      if (PEGADO_OK) return;
      var t = ev.target || {};
      if (CAMPOS_LIBRES.indexOf(t.id || "") >= 0) return;   // la clave del profesor sí se pega
      if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && (t.type === "text" || t.type === "search"))) {
        ev.preventDefault();
        ev.stopPropagation();
        mostrar();
      }
    }, true);
    document.addEventListener("drop", function (ev) {
      if (PEGADO_OK) return;
      var t = ev.target || {};
      if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && t.type === "text")) {
        ev.preventDefault();
        mostrar();
      }
    }, true);
  }

  /* al imprimir, los cuadros se estiran para que la respuesta salga completa */
  window.addEventListener("beforeprint", () => {
    $$("textarea").forEach(ta => {
      ta.dataset.alto = ta.style.height || "";
      ta.style.height = (ta.scrollHeight + 6) + "px";
    });
  });
  window.addEventListener("afterprint", () => {
    $$("textarea").forEach(ta => { ta.style.height = ta.dataset.alto || ""; });
  });

  document.addEventListener("DOMContentLoaded", init);
})();
