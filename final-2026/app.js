/* ============================================================
   Final de Ingeniería de Requerimientos 2026 — app del alumno
   - Una pregunta a la vez, con el caso de su bloque siempre visible.
   - IDs estables (A01-B = texto B original de A01). El orden de las
     opciones se baraja por intento con semilla determinista: cambia
     entre intentos y queda igual al recargar.
   - Guarda y corrige por ID original. No hay devolución durante la toma.
   - Entrega: comprobante local + JSON exportable (prototipo sin servidor).
   ============================================================ */
(function () {
  "use strict";

  var LS = "ir-final2026:estado";
  var LETRAS = ["A", "B", "C", "D"];
  var cfg = (EXAM.config || {});
  var DURACION_MIN = cfg.duracion_min || 120;

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function barajar(arr, seed) {
    var r = rng(seed), out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function ahora() { return new Date().toISOString(); }
  function hora(iso) { try { return new Date(iso).toLocaleTimeString("es-AR"); } catch (e) { return iso; } }
  function descargar(nombre, contenido) {
    var blob = new Blob([contenido], { type: "application/json;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ---------- estado ---------- */
  function nuevoIntento() {
    var r = rng(Date.now() >>> 0);
    var s = "";
    for (var i = 0; i < 8; i++) s += "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(r() * 32));
    return "F26-" + s;
  }
  var estado = cargar() || {
    version: 1, examen: EXAM.examenId, intento: nuevoIntento(),
    alumno: { nombre: "", legajo: "", comision: "", condicion: "" },
    iniciado: ahora(), respuestas: {}, desarrollos: {}, ia: {}, marcadas: {},
    guardado: null, entrega: null, indice: 0
  };
  function cargar() {
    try { var raw = localStorage.getItem(LS); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function persistir(silencioso) {
    estado.guardado = ahora();
    try { localStorage.setItem(LS, JSON.stringify(estado)); } catch (e) {}
    var chip = $("#chipGuardado");
    chip.textContent = "Guardado " + hora(estado.guardado);
    chip.className = "chip ok";
    if (!silencioso) { /* sin ruido extra */ }
  }

  /* ---------- pasos ---------- */
  var PASOS = [];
  EXAM.preguntas.forEach(function (p) { PASOS.push({ tipo: "A", id: p.id, q: p }); });
  EXAM.desarrollos.forEach(function (d) { PASOS.push({ tipo: "B", id: d.id, d: d }); });
  var TOTAL = PASOS.length;

  function ordenOpciones(q) {
    // semilla = intento + id de pregunta -> estable al recargar, distinta por intento
    return barajar(Object.keys(q.opciones), hash32(estado.intento + "|" + q.id));
  }
  function respondida(paso) {
    return paso.tipo === "A" ? !!estado.respuestas[paso.id] : !!(estado.desarrollos[paso.id] || "").trim();
  }
  function respondidas() { return PASOS.filter(respondida).length; }

  /* ---------- pintado general ---------- */
  function pintarCabecera() {
    document.title = EXAM.titulo;
    $("#titulo").textContent = EXAM.titulo;
    $("#sub").textContent = (EXAM.meta.institucion || "") + " · " + (EXAM.meta.carrera || "");
    var filas = [
      ["Asignatura", EXAM.meta.asignatura], ["Examen", EXAM.meta.examen],
      ["Curso / comisión", EXAM.meta.curso || "—"], ["Profesor", EXAM.meta.profesor],
      ["Fecha", cfg.fecha || "—"], ["Duración", DURACION_MIN + " min"],
      ["Aprobación", (cfg.puntaje_aprobacion || 6) + " puntos"]
    ];
    $("#meta").innerHTML = filas.map(function (f) {
      return "<div><dt>" + esc(f[0]) + ":</dt><dd>" + esc(f[1]) + "</dd></div>";
    }).join("");
    $("#consignaTxt").textContent = EXAM.consigna;
    $("#parteBIntro").textContent = EXAM.parteBIntro || "";
    $("#politicaIA").innerHTML = "<b>Uso de IA.</b> " + esc(cfg.politica_ia || "");
    $("#pieTexto").textContent = EXAM.titulo + " · " + (EXAM.meta.institucion || "");
  }

  function actualizarAvance() {
    var n = respondidas();
    $("#chipAvance").textContent = n + " de " + TOTAL + " respondidas";
    $("#progBar").style.width = (n / TOTAL * 100) + "%";
    var bar = $(".prog"); if (bar) bar.setAttribute("aria-valuenow", String(n));
  }

  /* ---------- vistas ---------- */
  function vista(nombre) {
    ["portada", "examen", "resumen", "entrega"].forEach(function (v) {
      $("#vista-" + v).hidden = (v !== nombre);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- examen ---------- */
  function irA(i) {
    if (i < 0) i = 0;
    if (i > TOTAL - 1) i = TOTAL - 1;
    estado.indice = i; persistir(true);
    pintarPaso();
  }

  function pintarPaso() {
    var paso = PASOS[estado.indice];
    var esA = paso.tipo === "A";
    $("#posicion").textContent = "Ítem " + (estado.indice + 1) + " de " + TOTAL +
      (esA ? " · Parte A" : " · Parte B");
    $("#btnAnterior").disabled = estado.indice === 0;
    $("#btnSiguiente").disabled = estado.indice === TOTAL - 1;
    $("#bloquePregunta").hidden = !esA;
    $("#bloqueDesarrollo").hidden = esA;

    if (esA) pintarPregunta(paso);
    else pintarDesarrollo(paso);
    actualizarAvance();
  }

  function pintarPregunta(paso) {
    var q = paso.q;
    var caso = (!q.microcaso && q.caso) ? EXAM.casos.filter(function (c) { return c.id === q.caso; })[0] : null;
    if (caso) {
      $("#bloqueCaso").hidden = false;
      $("#casoTitulo").textContent = caso.titulo;
      $("#casoTexto").textContent = caso.texto;
      $("#casoItems").innerHTML = EXAM.preguntas.filter(function (x) { return x.caso === caso.id; }).map(function (x) {
        var idx = PASOS.findIndex(function (p) { return p.id === x.id; });
        var est = estado.respuestas[x.id] ? "respondida" : "blanco";
        return '<button type="button" data-ir="' + idx + '" data-estado="' + est + '" data-marcada="' +
          (estado.marcadas[x.id] ? "true" : "false") + '" aria-current="' + (x.id === q.id) + '">' + esc(x.id) + '</button>';
      }).join("");
      $$("#casoItems button").forEach(function (b) {
        b.addEventListener("click", function () { irA(parseInt(b.dataset.ir, 10)); });
      });
    } else {
      $("#bloqueCaso").hidden = true;
    }

    $("#pregId").textContent = q.id + (q.microcaso ? " · microcaso independiente" : "");
    $("#pregTema").textContent = q.tema || "";
    $("#pregTexto").textContent = q.texto;

    var orden = ordenOpciones(q);
    $("#opciones").innerHTML = orden.map(function (orig, pos) {
      var elegida = estado.respuestas[q.id] === orig;
      return '<label class="opcion' + (elegida ? " elegida" : "") + '" data-orig="' + orig + '">' +
        '<input type="radio" name="' + q.id + '" value="' + orig + '"' + (elegida ? " checked" : "") + '>' +
        '<span class="marca">' + LETRAS[pos] + ')</span><span>' + esc(q.opciones[orig]) + '</span></label>';
    }).join("");
    $$("#opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        estado.respuestas[q.id] = inp.value;   // se guarda por ID ORIGINAL
        persistir();
        $$("#opciones .opcion").forEach(function (l) {
          l.classList.toggle("elegida", l.dataset.orig === inp.value);
        });
        actualizarAvance();
      });
    });
    var marcada = !!estado.marcadas[q.id];
    var bm = $("#btnMarcar");
    bm.setAttribute("aria-pressed", String(marcada));
    bm.textContent = marcada ? "⚑ Marcada para revisar" : "Marcar para revisar";
  }

  function pintarDesarrollo(paso) {
    var d = paso.d;
    $("#desId").textContent = d.id + " · " + d.titulo.replace(/^B\d{2}\s*·\s*/, "");
    $("#desTexto").textContent = d.consigna;
    var ta = $("#desRespuesta");
    ta.value = estado.desarrollos[d.id] || "";
    $("#desContador").textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + " palabras";
    var marcada = !!estado.marcadas[d.id];
    var bm = $("#btnMarcarB");
    bm.setAttribute("aria-pressed", String(marcada));
    bm.textContent = marcada ? "⚑ Marcada para revisar" : "Marcar para revisar";
    if (!ta.dataset.listo) {
      ta.addEventListener("input", function () {
        estado.desarrollos[d.id] = ta.value;
        $("#desContador").textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + " palabras";
        persistir(); actualizarAvance();
      });
      ta.dataset.listo = "1";
    }
  }

  function alternarMarca() {
    var id = PASOS[estado.indice].id;
    if (estado.marcadas[id]) delete estado.marcadas[id]; else estado.marcadas[id] = true;
    persistir(true);
    pintarPaso();
  }

  /* ---------- resumen ---------- */
  function pintarResumen() {
    var blancos = PASOS.filter(function (p) { return !respondida(p); }).map(function (p) { return p.id; });
    var marcadas = PASOS.filter(function (p) { return estado.marcadas[p.id]; }).map(function (p) { return p.id; });
    var box = $("#blancos");
    var faltaCondicion = !estado.alumno.condicion;
    var avisoCondicion = faltaCondicion
      ? ' <b>Falta la condición de cursada</b> (Regular, Globalizador o Promovido): completala en la portada.'
      : "";
    if (blancos.length) {
      box.hidden = false;
      box.className = "aviso fuerte";
      box.innerHTML = "⚠ Hay <b>" + blancos.length + " ítem(s) en blanco</b>: " + blancos.join(", ") +
        ". Podés volver a completarlos antes de confirmar." + avisoCondicion;
    } else {
      box.hidden = false; box.className = "aviso calmo";
      box.innerHTML = "✓ Los 25 ítems tienen respuesta. " +
        (marcadas.length ? "Tenés " + marcadas.length + " marcado(s) para revisar: " + marcadas.join(", ") + "." : "No hay ítems marcados para revisar.") +
        avisoCondicion;
    }
    $("#tablaResumen").innerHTML = PASOS.map(function (p, i) {
      var est = !respondida(p) ? "blanco" : (estado.marcadas[p.id] ? "marcada" : "respondida");
      var etiqueta = est === "blanco" ? "○ En blanco" : (est === "marcada" ? "⚑ Marcada (respondida)" : "✓ Respondida");
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(p.id) + "</td><td>" + (p.tipo === "A" ? "A · múltiple" : "B · desarrollo") +
        "</td><td class=\"estado " + est + "\">" + etiqueta + "</td><td><button type=\"button\" data-ir=\"" + i + "\">Ir</button></td></tr>";
    }).join("");
    $$("#tablaResumen button").forEach(function (b) {
      b.addEventListener("click", function () { vista("examen"); irA(parseInt(b.dataset.ir, 10)); });
    });
  }

  /* ---------- entrega ---------- */
  function armarPayload() {
    var blancos = PASOS.filter(function (p) { return !respondida(p); }).map(function (p) { return p.id; });
    var orden = {};
    EXAM.preguntas.forEach(function (q) { orden[q.id] = ordenOpciones(q); });
    var base = {
      v: 1, examen: EXAM.examenId, titulo: EXAM.titulo, intento: estado.intento,
      alumno: estado.alumno, iniciado: estado.iniciado, entregado: estado.entrega ? estado.entrega.entregado : ahora(),
      respuestas: estado.respuestas, desarrollos: estado.desarrollos, uso_ia: estado.ia,
      blancos: blancos, marcadas: Object.keys(estado.marcadas), orden_opciones: orden,
      politica_ia: cfg.politica_ia || ""
    };
    base.comprobante = {
      id: estado.intento,
      hash: "h" + hash32(JSON.stringify([base.respuestas, base.desarrollos, base.intento])).toString(16).toUpperCase(),
      respondidas: TOTAL - blancos.length, total: TOTAL, blancos: blancos.length
    };
    return base;
  }

  function confirmar() {
    var p = armarPayload();
    if (p.blancos.length) {
      var ok = window.confirm("Hay " + p.blancos.length + " ítem(s) en blanco: " + p.blancos.join(", ") +
        ".\n\n¿Confirmás la entrega igual?");
      if (!ok) { pintarResumen(); return; }
    }
    if (!estado.entrega) estado.entrega = { entregado: p.entregado, comprobante: p.comprobante };
    // reintento idempotente: se reusa el mismo comprobante y el mismo hash
    p.entregado = estado.entrega.entregado;
    p.comprobante = estado.entrega.comprobante;
    estado.payload = p;
    persistir(true);
    pintarEntrega(p);
    vista("entrega");
  }

  function pintarEntrega(p) {
    p = p || estado.payload || armarPayload();
    $("#comprobante").innerHTML =
      '<div class="comp"><span class="sello">✓ ENTREGA CONFIRMADA</span>' +
      "<dl>" +
      "<div><dt>Intento</dt><dd><code>" + esc(p.comprobante.id) + "</code></dd></div>" +
      "<div><dt>Huella de la entrega</dt><dd><code>" + esc(p.comprobante.hash) + "</code></dd></div>" +
      "<div><dt>Alumno/a</dt><dd>" + esc(p.alumno.nombre || "(sin nombre)") + "</dd></div>" +
      "<div><dt>Legajo</dt><dd>" + esc(p.alumno.legajo || "—") + "</dd></div>" +
      "<div><dt>Comisión / equipo</dt><dd>" + esc(p.alumno.comision || "—") + "</dd></div>" +
      "<div><dt>Condición de cursada</dt><dd>" + esc(p.alumno.condicion || "—") + "</dd></div>" +
      "<div><dt>Entregado</dt><dd>" + esc(new Date(p.entregado).toLocaleString("es-AR")) + "</dd></div>" +
      "<div><dt>Respondidas</dt><dd>" + p.comprobante.respondidas + " de " + p.comprobante.total +
      (p.comprobante.blancos ? " (en blanco: " + p.comprobante.blancos + ")" : "") + "</dd></div>" +
      "</dl></div>";
    $("#notaEntrega").innerHTML =
      "<b>Importante:</b> este comprobante es local (prototipo sin servidor). La entrega oficial es el archivo " +
      "<b>JSON</b> que descargás con el botón de arriba: envialo por el medio institucional indicado por la cátedra. " +
      "Si reintentás la descarga, se vuelve a generar <b>la misma entrega</b> (mismo intento y misma huella), así que no se duplica.";
    var detalleA = EXAM.preguntas.map(function (q) {
      var r = estado.respuestas[q.id];
      return "<tr><td>" + esc(q.id) + "</td><td>" + (r ? "✓ " + esc(r) : "○ en blanco") + "</td></tr>";
    }).join("");
    var detalleB = EXAM.desarrollos.map(function (d) {
      var t = (estado.desarrollos[d.id] || "").trim();
      return "<tr><td>" + esc(d.id) + "</td><td>" + (t ? "✓ " + t.split(/\s+/).length + " palabras" : "○ en blanco") + "</td></tr>";
    }).join("");
    $("#detalleEntrega").innerHTML =
      "<h3>Parte A</h3><div class=\"tabla-scroll\"><table class=\"tabla\"><thead><tr><th>Ítem</th><th>Respuesta (ID original)</th></tr></thead><tbody>" +
      detalleA + "</tbody></table></div><h3>Parte B</h3><div class=\"tabla-scroll\"><table class=\"tabla\"><thead><tr><th>Consigna</th><th>Estado</th></tr></thead><tbody>" +
      detalleB + "</tbody></table></div>";
  }

  function descargarEntrega() {
    var p = estado.payload || armarPayload();
    var nombre = "entrega-" + EXAM.examenId + "-" + (p.alumno.legajo || "s-legajo") + "-" + p.comprobante.id + ".json";
    descargar(nombre, JSON.stringify(p, null, 2));
  }

  /* ---------- reloj ---------- */
  function arrancarReloj() {
    var chip = $("#chipReloj");
    function tick() {
      if (estado.entrega) { chip.textContent = "Entrega cerrada"; chip.className = "chip ok"; return; }
      var inicio = new Date(estado.iniciado).getTime();
      var restante = DURACION_MIN * 60000 - (Date.now() - inicio);
      if (restante <= 0) {
        chip.textContent = "⏰ Tiempo cumplido — entregá ahora";
        chip.className = "chip warn";
        return;
      }
      var m = Math.floor(restante / 60000), s = Math.floor((restante % 60000) / 1000);
      chip.textContent = "⏱ Restan " + m + ":" + (s < 10 ? "0" : "") + s;
      chip.className = "chip";
      setTimeout(tick, 1000);
    }
    tick();
  }

  /* ---------- teclado ---------- */
  function teclado(ev) {
    var t = ev.target || {};
    var enTexto = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "");
    if (ev.key === "Escape") return;
    if (enTexto && ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    var k = (ev.key || "").toUpperCase();
    if (ev.key === "ArrowRight") { irA(estado.indice + 1); ev.preventDefault(); return; }
    if (ev.key === "ArrowLeft") { irA(estado.indice - 1); ev.preventDefault(); return; }
    if (k === "M" && !enTexto) { alternarMarca(); ev.preventDefault(); return; }
    if (LETRAS.indexOf(k) >= 0 && !enTexto && PASOS[estado.indice].tipo === "A") {
      var orden = ordenOpciones(PASOS[estado.indice].q);
      var orig = orden[LETRAS.indexOf(k)];
      if (orig) {
        estado.respuestas[PASOS[estado.indice].id] = orig;
        persistir(); pintarPaso();
      }
      ev.preventDefault();
    }
  }

  function datosAlumno() {
    return {
      nombre: $("#alumnoNombre").value.trim(),
      legajo: $("#alumnoLegajo").value.trim(),
      comision: $("#alumnoComision").value.trim(),
      condicion: $("#alumnoCondicion") ? $("#alumnoCondicion").value : ""
    };
  }

  /* ---------- inicio ---------- */
  function iniciar() {
    pintarCabecera();
    arrancarReloj();
    $("#alumnoNombre").value = estado.alumno.nombre || "";
    $("#alumnoLegajo").value = estado.alumno.legajo || "";
    $("#alumnoComision").value = estado.alumno.comision || "";
    if ($("#alumnoCondicion")) $("#alumnoCondicion").value = estado.alumno.condicion || "";
    ["alumnoNombre", "alumnoLegajo", "alumnoComision", "alumnoCondicion"].forEach(function (id) {
      var el = $("#" + id);
      if (el) el.addEventListener("change", function () { estado.alumno = datosAlumno(); persistir(); });
    });
    if (respondidas() > 0 || estado.entrega) {
      $("#avisoReanudar").textContent = "Hay un intento en curso (" + respondidas() + " de " + TOTAL +
        " respondidas, intento " + estado.intento + ").";
      $("#btnEmpezar").textContent = "Reanudar el examen";
    }
    if (estado.entrega) { pintarEntrega(); vista("entrega"); }

    $("#btnEmpezar").addEventListener("click", function () {
      estado.alumno = datosAlumno();
      persistir(true); vista("examen"); pintarPaso();
    });
    $("#btnAnterior").addEventListener("click", function () { irA(estado.indice - 1); });
    $("#btnSiguiente").addEventListener("click", function () { irA(estado.indice + 1); });
    $("#btnMarcar").addEventListener("click", alternarMarca);
    $("#btnMarcarB").addEventListener("click", alternarMarca);
    $("#btnResumen").addEventListener("click", function () { pintarResumen(); vista("resumen"); });
    $("#btnVolverExamen").addEventListener("click", function () { vista("examen"); pintarPaso(); });
    $("#btnConfirmar").addEventListener("click", confirmar);
    $("#btnDescargarJson").addEventListener("click", descargarEntrega);
    $("#btnCopiarComprobante").addEventListener("click", function () {
      var p = estado.payload || armarPayload();
      var txt = "Entrega " + EXAM.titulo + "\nIntento: " + p.comprobante.id + "\nHuella: " + p.comprobante.hash +
        "\nAlumno/a: " + (p.alumno.nombre || "") + "\nLegajo: " + (p.alumno.legajo || "") +
        "\nRespondidas: " + p.comprobante.respondidas + "/" + p.comprobante.total +
        "\nEntregado: " + p.entregado;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(function () { alert("Comprobante copiado."); },
          function () { window.prompt("Copiá el comprobante:", txt); });
      } else { window.prompt("Copiá el comprobante:", txt); }
    });
    $("#btnImprimir").addEventListener("click", function () { window.print(); });
    $("#btnReiniciar").addEventListener("click", function () {
      if (!window.confirm("¿Borrar el borrador de este navegador y empezar un intento nuevo?")) return;
      localStorage.removeItem(LS);
      location.reload();
    });
    document.addEventListener("keydown", teclado);
    actualizarAvance();
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
