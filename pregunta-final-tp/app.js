/* Pregunta final · Inventario del TP por temas · alumno y corrección */
(function () {
  "use strict";
  var P = window.PREGUNTA;
  var LS = "ir-inventario:estado";
  var APP_VERSION = "pf1";
  var SECRETO = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function palabras(t) { return (t || "").trim() ? (t || "").trim().split(/\s+/).length : 0; }
  function tiene(t) { return !!(t || "").replace(/\s+/g, "").length; }
  function ahora() { return new Date().toISOString(); }

  function nuevo() {
    return { intento: "INV-" + Date.now().toString(36).toUpperCase(), iniciado: ahora(),
             alumno: { nombre: "", legajo: "", comision: "" }, artefactos: {}, decisiones: {}, faltantes: "", entregado: null };
  }
  function cargar() { try { var v = localStorage.getItem(LS); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  /* El estado guardado puede venir de una versión anterior: se fusiona con los valores
     por defecto para que ninguna clave nueva falte. */
  var estado = (function () {
    var base = nuevo(), guardado = cargar();
    if (!guardado) return base;
    for (var k in guardado) if (Object.prototype.hasOwnProperty.call(guardado, k)) base[k] = guardado[k];
    return base;
  })();
  function persistir() {
    try { localStorage.setItem(LS, JSON.stringify(estado));
      var c = $("#chipGuardado"); if (c) c.textContent = "Guardado " + new Date().toLocaleTimeString("es-AR");
    } catch (e) {}
  }
  function completo(id) { return tiene(estado.artefactos[id]) && tiene(estado.decisiones[id]); }
  function actualizarAvance() {
    var n = P.temas.filter(function (t) { return completo(t.id); }).length;
    $("#chipAvance").textContent = n + " de " + P.temas.length + " temas";
    $("#progBar").style.width = (n / P.temas.length * 100) + "%";
    var b = $(".prog"); if (b) b.setAttribute("aria-valuenow", String(n));
    return n;
  }

  function pintarCabecera() {
    $("#sub").textContent = P.subtitulo + " · " + P.meta.asignatura;
    $("#meta").innerHTML = [["Profesor", P.meta.profesor], ["Curso", P.meta.curso], ["Puntaje", P.puntaje_total + " puntos"]]
      .map(function (f) { return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("");
    $("#consignaTxt").textContent = P.consigna;
    $("#ayudaTxt").textContent = P.ayuda;
    $("#rubricaResumen").innerHTML = P.rubrica.map(function (r) {
      return '<div class="banco"><b>' + esc(r.criterio) + " — " + r.puntos + " puntos</b><br><span class='hint'>" + esc(r.detalle) + "</span></div>";
    }).join("");
    $("#pieTexto").textContent = P.titulo + " · Prof. " + P.meta.profesor + " · versión " + APP_VERSION;
  }

  function pintarTemas() {
    $("#items").innerHTML = P.temas.map(function (t, i) {
      return '<div class="card item" id="item-' + t.id + '" tabindex="0">' +
        '<div class="encabezado"><span class="idq">' + (i + 1) + ". " + esc(t.tema) + "</span>" +
        '<span class="chip">' + esc(t.id) + "</span>" +
        '<span class="chip pts">1 punto</span></div>' +
        '<p class="hint">' + esc(t.pista) + "</p>" +
        '<label class="field">Artefactos de tu entrega (nombre, ID o sección, versión o fecha)' +
        '<textarea rows="3" data-art="' + t.id + '" placeholder="Ej.: LEL v2, entradas pedido retenido y liberación; SRS 2.3, RF-07…">' +
        esc(estado.artefactos[t.id] || "") + "</textarea></label>" +
        '<p class="hint"><span data-ca="' + t.id + '">' + palabras(estado.artefactos[t.id]) + " palabras</span></p>" +
        '<label class="field">Qué decisión permitió tomar' +
        '<textarea rows="3" data-dec="' + t.id + '" placeholder="Ej.: con el LEL acordamos que «liberar» significa cosas distintas en ventas y depósito, y reescribimos el RF-07.">' +
        esc(estado.decisiones[t.id] || "") + "</textarea></label>" +
        '<p class="hint"><span data-cd="' + t.id + '">' + palabras(estado.decisiones[t.id]) + " palabras</span></p>" +
        "</div>";
    }).join("");

    $$("#items textarea[data-art]").forEach(function (ta) {
      ta.addEventListener("input", function () {
        estado.artefactos[ta.dataset.art] = ta.value;
        var c = document.querySelector('#items [data-ca="' + ta.dataset.art + '"]');
        if (c) c.textContent = palabras(ta.value) + " palabras";
        persistir(); actualizarAvance();
      });
    });
    $$("#items textarea[data-dec]").forEach(function (ta) {
      ta.addEventListener("input", function () {
        estado.decisiones[ta.dataset.dec] = ta.value;
        var c = document.querySelector('#items [data-cd="' + ta.dataset.dec + '"]');
        if (c) c.textContent = palabras(ta.value) + " palabras";
        persistir(); actualizarAvance();
      });
    });
  }

  function vista(n) {
    ["portada", "trabajo", "resumen", "entrega"].forEach(function (v) {
      var el = $("#vista-" + v); if (el) el.hidden = (v !== n);
    });
    window.scrollTo(0, 0);
  }

  function pintarResumen() {
    var faltan = P.temas.filter(function (t) { return !completo(t.id); }).map(function (t) { return t.tema; });
    var box = $("#blancos");
    box.hidden = false;
    if (faltan.length) {
      box.className = "aviso";
      box.innerHTML = "○ Quedan " + faltan.length + " tema(s) incompletos (falta el artefacto o la decisión): <b>" +
        esc(faltan.join(" · ")) + "</b>. <b>Podés entregar igual</b>: quedan marcados para la revisión del profesor.";
    } else {
      box.className = "aviso calmo";
      box.innerHTML = "✓ Los " + P.temas.length + " temas están completos.";
    }
    $("#tablaResumen").innerHTML = P.temas.map(function (t, i) {
      var ok = completo(t.id);
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(t.tema) + "</td>" +
        '<td class="estado ' + (ok ? "respondida" : "blanco") + '">' + (ok ? "✓ Completo" : "○ Incompleto") + "</td>" +
        '<td><button type="button" data-id="' + t.id + '">Ir</button></td></tr>';
    }).join("");
    $$("#tablaResumen button").forEach(function (b) {
      b.addEventListener("click", function () {
        vista("trabajo");
        var el = document.getElementById("item-" + b.dataset.id);
        if (el) { try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); }
          el.classList.add("destello"); setTimeout(function () { el.classList.remove("destello"); }, 1500); }
      });
    });
  }

  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/=+$/, ""); }
  function armarPayload() {
    return {
      v: 1, examen: P.id, titulo: P.titulo, intento: estado.intento, alumno: estado.alumno,
      iniciado: estado.iniciado, entregado: estado.entregado || ahora(),
      temas: P.temas.map(function (t) {
        return { id: t.id, tema: t.tema, artefactos: estado.artefactos[t.id] || "", decision: estado.decisiones[t.id] || "" };
      }),
      faltantes: estado.faltantes || "",
      incompletos: P.temas.filter(function (t) { return !completo(t.id); }).map(function (t) { return t.id; })
    };
  }
  function codigoDe(p) { return "INV-" + b64(JSON.stringify({ v: 1, examen: p.examen, alumno: p.alumno, intento: p.intento, temas: p.temas, faltantes: p.faltantes })); }

  function confirmar() {
    var p = armarPayload();
    var falt = p.incompletos.length;
    if (falt && !window.confirm("Quedan " + falt + " tema(s) incompletos. ¿Entregás igual? Quedan marcados para la revisión del profesor.")) { pintarResumen(); return; }
    estado.entregado = estado.entregado || p.entregado;
    p.entregado = estado.entregado;
    estado.payload = p; estado.codigo = codigoDe(p); persistir();
    pintarEntrega(p); vista("entrega");
    var ck = $("#cardClave"); if (ck) { ck.hidden = false; try { ck.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
    var cd = $("#claveDocente"); if (cd) cd.focus();
  }

  function pintarEntrega(p) {
    p = p || estado.payload || armarPayload();
    var c = estado.codigo || codigoDe(p);
    $("#comprobante").innerHTML = '<div class="comp"><span class="sello">✓ ENTREGA CONFIRMADA</span><dl>' +
      "<div><dt>Intento</dt><dd><code>" + esc(p.intento) + "</code></dd></div>" +
      "<div><dt>Alumno/a</dt><dd>" + esc(p.alumno.nombre || "(sin nombre)") + "</dd></div>" +
      "<div><dt>Legajo</dt><dd>" + esc(p.alumno.legajo || "—") + "</dd></div>" +
      "<div><dt>Entregado</dt><dd>" + esc(new Date(p.entregado).toLocaleString("es-AR")) + "</dd></div>" +
      "<div><dt>Temas completos</dt><dd>" + (P.temas.length - p.incompletos.length) + " de " + P.temas.length + "</dd></div></dl></div>";
    var box = $("#codigoEntrega");
    box.hidden = false;
    box.innerHTML = "<b>Código de entrega</b>:<br><code style='word-break:break-all'>" + esc(c) + "</code>";
    $("#notaEntrega").innerHTML = "<b>Importante:</b> descargá el JSON o copiá el código y envialo por el medio que indique la cátedra.";
  }

  /* ---------- corrección ---------- */
  var CLAVE_HASH = "22458e85";   // ir2026ir
  function hash(t) {
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function desbloquear(clave) {
    if (hash(clave) === CLAVE_HASH) return Promise.resolve({ ok: true });
    return Promise.reject(new Error("Clave docente incorrecta."));
  }
  function intentarDesbloqueo() {
    var clave = $("#claveDocente").value, msg = $("#gateMsg");
    if (!clave) { msg.className = "hint aviso-rojo"; msg.textContent = "Ingresá la clave docente."; return; }
    msg.className = "hint"; msg.textContent = "Verificando…";
    desbloquear(clave).then(function () {
      SECRETO = true;
      msg.className = "hint"; msg.textContent = "✓ Clave correcta.";
      $("#cardClave").hidden = true;
      pintarCorreccion(estado.payload || armarPayload());
    }).catch(function (e) { msg.className = "hint aviso-rojo"; msg.textContent = "✗ " + e.message; });
  }

  function pintarCorreccion(p) {
    var html = '<div class="aviso info">Asigná el puntaje por tema (0 · 0,5 · 1) y la calidad de las decisiones (0 · 1,5 · 3). ' +
      "El total es sobre " + P.puntaje_total + " puntos.</div>";
    html += '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>#</th><th>Tema</th><th>Artefactos</th><th>Decisión</th>' +
      "<th class='c'>Tema</th></tr></thead><tbody>" + P.temas.map(function (t, i) {
        var x = (p.temas || []).filter(function (y) { return y.id === t.id; })[0] || {};
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(t.tema) + "</td><td>" + (esc(x.artefactos || "").replace(/\n/g, "<br>") || "<i>vacío</i>") +
          "</td><td>" + (esc(x.decision || "").replace(/\n/g, "<br>") || "<i>vacío</i>") + "</td>" +
          '<td class="c"><select data-tema="' + t.id + '"><option value="0">0</option><option value="0.5">0,5</option><option value="1">1</option></select></td></tr>';
      }).join("") + "</tbody></table></div>";
    html += '<div class="fila"><label>Calidad de las decisiones: <select id="calidad"><option value="0">0</option><option value="1.5">1,5</option><option value="3">3</option></select></label>' +
      '<label>Comentario: <input type="text" id="comentario" placeholder="observación para el alumno" style="min-width:320px;padding:7px;border:1px solid var(--line);border-radius:6px;font:inherit"></label></div>';
    if (p.faltantes) html += '<div class="banco"><b>Artefactos faltantes:</b> ' + esc(p.faltantes) + "</div>";
    html += '<div class="nota" id="notaBox"></div><div class="acciones"><button class="btn ghost" id="btnCsv">Exportar CSV</button>' +
      '<button class="btn ghost" id="btnImprimirCorr">Imprimir / PDF</button></div>';
    $("#correccion").innerHTML = html;
    $("#cardCorreccion").hidden = false;
    $$("#correccion select").forEach(function (s) { s.addEventListener("change", recalcular); });
    var bc = $("#btnCsv"); if (bc) bc.addEventListener("click", exportarCsv);
    var bi = $("#btnImprimirCorr"); if (bi) bi.addEventListener("click", imprimir);
    recalcular();
  }

  function recalcular() {
    var temas = 0;
    $$("#correccion select[data-tema]").forEach(function (s) { temas += Number(s.value || 0); });
    var cal = Number(($("#calidad") || {}).value || 0);
    var total = temas + cal;
    var box = $("#notaBox");
    if (box) box.innerHTML = "<div><div class='big'>" + String(temas).replace(".", ",") + " / 7</div><div class='lbl'>Cobertura de temas</div></div>" +
      "<div><div class='big'>" + String(cal).replace(".", ",") + " / 3</div><div class='lbl'>Calidad de las decisiones</div></div>" +
      "<div><div class='big'>" + String(total).replace(".", ",") + " / " + P.puntaje_total + "</div><div class='lbl'>Total</div></div>";
  }

  function exportarCsv() {
    var p = estado.payload || armarPayload();
    var head = ["Alumno", "Legajo", "Comision", "Intento", "TemasCobertura", "Calidad", "Total", "Comentario"];
    var temas = 0;
    $$("#correccion select[data-tema]").forEach(function (s) { temas += Number(s.value || 0); });
    var cal = Number(($("#calidad") || {}).value || 0);
    var fila = [p.alumno.nombre, p.alumno.legajo, p.alumno.comision, p.intento, temas, cal, temas + cal, ($("#comentario") || {}).value || ""];
    var csv = [head.join(";"), fila.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";")].join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "correccion-inventario-" + (p.alumno.legajo || "s-legajo") + ".csv";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function enIframe() { try { return window.self !== window.top; } catch (e) { return true; } }
  function imprimir() {
    if (!enIframe()) { window.print(); return; }
    var cuerpo = ($("#comprobante") ? $("#comprobante").outerHTML : "") +
      ($("#cardCorreccion") && !$("#cardCorreccion").hidden ? $("#cardCorreccion").outerHTML : "");
    var css = "body{font:13px/1.5 Helvetica,Arial,sans-serif;color:#16202b;margin:22px}" +
      "h1{font-size:18px;margin:0 0 4px}h2{font-size:15px;margin:16px 0 6px;color:#12496b}" +
      "table{border-collapse:collapse;width:100%;font-size:12px;margin:6px 0}th,td{border:1px solid #d6dee7;padding:4px 6px;text-align:left}" +
      "th{background:#f1f6fa}td.c{text-align:center}.nota{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}" +
      ".nota>div{background:#f6fafd;border:1px solid #d9e8f4;border-radius:8px;padding:8px;text-align:center}" +
      ".nota .big{font-size:20px;font-weight:700;color:#12496b}.nota .lbl{font-size:11px;color:#5b6a79}" +
      "code{font-family:ui-monospace,Menlo,monospace;word-break:break-all}";
    var html = "<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'><title>" + esc(P.titulo) + "</title><style>" + css +
      "</style></head><body><h1>" + esc(P.titulo) + "</h1>" + cuerpo + "</body></html>";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    a.download = "correccion-inventario-" + ((estado.payload && estado.payload.alumno.legajo) || "s-legajo") + ".html";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    var av = $("#avisoImpresion");
    if (av) { av.hidden = false; av.textContent = "⚠ El panel de vista previa bloquea el diálogo de impresión. Descargué el documento en HTML: abrilo y usá Imprimir → Guardar como PDF."; }
    else window.alert("El panel de vista previa bloquea el diálogo de impresión. Descargué el documento en HTML.");
  }

  /* ---------- bloqueo de pegado ---------- */
  var PEGADO_OK = false;
  function montarBloqueoPegado() {
    var aviso = document.createElement("div");
    aviso.id = "avisoPegado"; aviso.setAttribute("role", "alert");
    aviso.style.cssText = "display:none;position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;" +
      "background:#8c1c2b;color:#fff;padding:14px 18px;border-radius:10px;max-width:560px;box-shadow:0 8px 24px rgba(0,0,0,.35);" +
      "font:15px/1.45 system-ui,-apple-system,sans-serif";
    aviso.innerHTML = "<b>\uD83D\uDEAB No se puede pegar texto.</b><br>En esta instancia las respuestas se escriben a mano.<br>" +
      "<span style='font-size:.9em;opacity:.9'>Solo se saca con la clave del profesor.</span>" +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="clavePegado" type="password" placeholder="Clave del profesor" style="flex:1;min-width:180px;padding:7px 9px;border-radius:6px;border:0;font:inherit;color:#222">' +
      '<button id="btnClavePegado" type="button" style="padding:7px 12px;border:0;border-radius:6px;background:#fff;color:#8c1c2b;font-weight:600;cursor:pointer">Habilitar pegado</button>' +
      '</div><div id="msgPegado" style="margin-top:8px;font-size:.9em"></div>';
    document.body.appendChild(aviso);
    try { if (localStorage.getItem("pegadoAviso") === "1") mostrar(); } catch (e) {}
    function mostrar() {
      try { localStorage.setItem("pegadoAviso", "1"); } catch (e) {}
      aviso.style.display = "block";
      var m = document.getElementById("msgPegado"); if (m) m.textContent = "";
      var c = document.getElementById("clavePegado"); if (c) { c.value = ""; c.focus(); }
    }
    document.getElementById("clavePegado").addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("btnClavePegado").click(); });
    document.getElementById("btnClavePegado").addEventListener("click", function () {
      if (hash(document.getElementById("clavePegado").value) === CLAVE_HASH) {
        PEGADO_OK = true; try { localStorage.removeItem("pegadoAviso"); } catch (e) {} aviso.style.display = "none";
      } else { document.getElementById("msgPegado").textContent = "Clave incorrecta."; }
    });
    document.addEventListener("paste", function (ev) {
      if (PEGADO_OK) return;
      var t = ev.target || {};
      if (["claveDocente", "clavePegado"].indexOf(t.id || "") >= 0) return;
      if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && t.type === "text")) { ev.preventDefault(); ev.stopPropagation(); mostrar(); }
    }, true);
  }

  function iniciar() {
    pintarCabecera(); pintarTemas(); montarBloqueoPegado(); actualizarAvance();
    $("#alumnoNombre").value = estado.alumno.nombre || "";
    $("#alumnoLegajo").value = estado.alumno.legajo || "";
    $("#alumnoComision").value = estado.alumno.comision || "";
    $("#faltantes").value = estado.faltantes || "";
    $("#contFaltantes").textContent = palabras(estado.faltantes) + " palabras";
    $("#faltantes").addEventListener("input", function () {
      estado.faltantes = $("#faltantes").value;
      $("#contFaltantes").textContent = palabras(estado.faltantes) + " palabras";
      persistir();
    });
    ["alumnoNombre", "alumnoLegajo", "alumnoComision"].forEach(function (id) {
      var el = $("#" + id);
      if (el) el.addEventListener("change", function () {
        estado.alumno = { nombre: $("#alumnoNombre").value.trim(), legajo: $("#alumnoLegajo").value.trim(), comision: $("#alumnoComision").value.trim() };
        persistir();
      });
    });
    if (actualizarAvance() > 0 || estado.entregado) {
      $("#avisoReanudar").textContent = "Hay un intento en curso.";
      $("#btnEmpezar").textContent = "Reanudar";
      $("#btnDatos").hidden = false;
    }
    if (estado.entregado) { pintarEntrega(estado.payload); vista("entrega"); }
    $("#btnEmpezar").addEventListener("click", function () {
      estado.alumno = { nombre: $("#alumnoNombre").value.trim(), legajo: $("#alumnoLegajo").value.trim(), comision: $("#alumnoComision").value.trim() };
      $("#btnDatos").hidden = false; persistir(); vista("trabajo");
    });
    $("#btnDatos").addEventListener("click", function () { vista("portada"); });
    $("#btnResumen").addEventListener("click", function () { vista("resumen"); pintarResumen(); });
    $("#btnVolver").addEventListener("click", function () { vista("trabajo"); });
    $("#btnConfirmar").addEventListener("click", confirmar);
    $("#btnDesbloquear").addEventListener("click", intentarDesbloqueo);
    $("#claveDocente").addEventListener("keydown", function (e) { if (e.key === "Enter") intentarDesbloqueo(); });
    $("#btnImprimir").addEventListener("click", imprimir);
    $("#btnDescargarJson").addEventListener("click", function () {
      var p = estado.payload || armarPayload();
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
      a.download = "inventario-tp-" + (p.alumno.legajo || "s-legajo") + ".json";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    });
    $("#btnCopiarCodigo").addEventListener("click", function () {
      var c = estado.codigo || codigoDe(estado.payload || armarPayload());
      if (navigator.clipboard) navigator.clipboard.writeText(c).then(function () { alert("Código copiado."); }, function () { window.prompt("Copiá el código:", c); });
      else window.prompt("Copiá el código:", c);
    });
    $("#btnReiniciar").addEventListener("click", function () {
      if (!window.confirm("¿Borrar el borrador de este navegador?")) return;
      localStorage.removeItem(LS); location.reload();
    });
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
