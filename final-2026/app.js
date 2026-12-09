/* ============================================================
   Final de Ingeniería de Requerimientos 2026 — app del alumno
   - Una pregunta a la vez, con el caso de su bloque siempre visible.
   - Cada ítem muestra Tema evaluado, Clase(s) y Referencia de estudio.
     En toma cerrada la referencia va como texto y el enlace se habilita al
     entregar; en modo práctica el enlace está activo desde el inicio.
   - IDs estables (A01-B = texto B original de A01); el orden de las opciones
     se baraja por intento con semilla determinista (estable al recargar).
   - El resumen, la confirmación y la corrección piden la CLAVE DOCENTE.
   - La clave de respuestas viaja cifrada (AES-GCM + PBKDF2) y se descifra
     en el navegador del profesor con esa clave: nunca está en claro.
   ============================================================ */
(function () {
  "use strict";

  var LS = "ir-final2026:estado";
  var LETRAS = ["A", "B", "C", "D"];
  var cfg = (EXAM.config || {});
  var DURACION_MIN = cfg.duracion_min || 120;
  var REF = cfg.referencias || {};
  var MODO = cfg.modo || "cerrada";
  var PUNTAJE = EXAM.puntaje || { parteA_total: 4, parteA_por_acierto: 0.2, parteB_total: 6, parteB_por_consigna: 1.2 };

  var SECRETO = null;        // material docente descifrado (solo en memoria)
  var ENTREGAS = [];         // entregas corregidas en el modo docente
  var SEL = -1;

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
  function n2(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function descargar(nombre, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo || "application/json;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function b64bytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /* ---------- estado ---------- */
  function nuevoIntento() {
    var r = rng(Date.now() >>> 0), s = "";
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
  function persistir() {
    estado.guardado = ahora();
    try { localStorage.setItem(LS, JSON.stringify(estado)); } catch (e) {}
    var chip = $("#chipGuardado");
    chip.textContent = "Guardado " + hora(estado.guardado);
    chip.className = "chip ok";
  }

  /* ---------- pasos ---------- */
  var PASOS = [];
  EXAM.preguntas.forEach(function (p) { PASOS.push({ tipo: "A", id: p.id, q: p }); });
  EXAM.desarrollos.forEach(function (d) { PASOS.push({ tipo: "B", id: d.id, d: d }); });
  var TOTAL = PASOS.length;

  function ordenOpciones(q) {
    return barajar(Object.keys(q.opciones), hash32(estado.intento + "|" + q.id));
  }
  function respondida(paso) {
    return paso.tipo === "A" ? !!estado.respuestas[paso.id] : !!(estado.desarrollos[paso.id] || "").trim();
  }
  function respondidas() { return PASOS.filter(respondida).length; }

  /* ---------- cabecera ---------- */
  function pintarCabecera() {
    document.title = EXAM.titulo;
    $("#titulo").textContent = EXAM.titulo;
    $("#sub").textContent = (EXAM.meta.institucion || "") + " · " + (EXAM.meta.carrera || "");
    var filas = [
      ["Asignatura", EXAM.meta.asignatura], ["Examen", EXAM.meta.examen],
      ["Curso / comisión", EXAM.meta.curso || "—"], ["Profesor", EXAM.meta.profesor],
      ["Fecha", cfg.fecha || "—"], ["Duración", DURACION_MIN + " min"],
      ["Aprobación", (cfg.puntaje_aprobacion || 6) + " puntos"],
      ["Modalidad", MODO === "practica" ? "Práctica (referencias con enlace)" : "Toma cerrada"]
    ];
    $("#meta").innerHTML = filas.map(function (f) {
      return "<div><dt>" + esc(f[0]) + ":</dt><dd>" + esc(f[1]) + "</dd></div>";
    }).join("");
    $("#consignaTxt").textContent = EXAM.consigna;
    $("#parteBIntro").textContent = EXAM.parteBIntro || "";
    var pol = (cfg.politica_ia || "").trim();
    var cajaPol = $("#politicaIA");
    if (pol) { cajaPol.hidden = false; cajaPol.innerHTML = "<b>Uso de IA.</b> " + esc(pol); }
    else { cajaPol.hidden = true; cajaPol.innerHTML = ""; }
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
    ["portada", "examen", "resumen", "entrega", "docente"].forEach(function (v) {
      $("#vista-" + v).hidden = (v !== nombre);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- referencias de estudio ---------- */
  function pintarRef(el, item) {
    if (!REF.mostrar || !item || !(item.referencia || []).length) { el.hidden = true; return; }
    var enlazar = (MODO === "practica") || !!estado.entrega;
    var links = (item.referencia || []).map(function (r) {
      return enlazar
        ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.texto) + "</a>"
        : "<span>" + esc(r.texto) + "</span>";
    }).join(' <span class="sep">·</span> ');
    el.hidden = false;
    el.innerHTML =
      '<div class="ref-linea"><span class="chip">Tema evaluado: ' + esc(item.tema || "—") + "</span>" +
      '<span class="chip">Clase(s): ' + esc(item.clases || "—") + "</span></div>" +
      '<div class="ref-linea"><span class="ref-lbl">Referencia de estudio:</span> ' + links +
      (enlazar ? "" : ' <em class="ref-nota">(el enlace se habilita al entregar)</em>') + "</div>";
  }

  /* ---------- examen ---------- */
  function irA(i) {
    if (i < 0) i = 0;
    if (i > TOTAL - 1) i = TOTAL - 1;
    estado.indice = i; persistir();
    pintarPaso();
  }

  function pintarPaso() {
    var paso = PASOS[estado.indice];
    var esA = paso.tipo === "A";
    $("#posicion").textContent = "Ítem " + (estado.indice + 1) + " de " + TOTAL + (esA ? " · Parte A" : " · Parte B");
    $("#btnAnterior").disabled = estado.indice === 0;
    $("#btnSiguiente").disabled = estado.indice === TOTAL - 1;
    $("#bloquePregunta").hidden = !esA;
    $("#bloqueDesarrollo").hidden = esA;
    if (esA) pintarPregunta(paso); else pintarDesarrollo(paso);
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
          (estado.marcadas[x.id] ? "true" : "false") + '" aria-current="' + (x.id === q.id) + '">' + esc(x.id) + "</button>";
      }).join("");
      $$("#casoItems button").forEach(function (b) {
        b.addEventListener("click", function () { irA(parseInt(b.dataset.ir, 10)); });
      });
    } else {
      $("#bloqueCaso").hidden = true;
    }

    $("#pregId").textContent = q.id + (q.microcaso ? " · microcaso independiente" : "");
    $("#pregTema").textContent = q.tema || "";
    pintarRef($("#pregRef"), q);
    $("#pregTexto").textContent = q.texto;

    var orden = ordenOpciones(q);
    $("#opciones").innerHTML = orden.map(function (orig, pos) {
      var elegida = estado.respuestas[q.id] === orig;
      return '<label class="opcion' + (elegida ? " elegida" : "") + '" data-orig="' + orig + '">' +
        '<input type="radio" name="' + q.id + '" value="' + orig + '"' + (elegida ? " checked" : "") + ">" +
        '<span class="marca">' + LETRAS[pos] + ')</span><span>' + esc(q.opciones[orig]) + "</span></label>";
    }).join("");
    $$("#opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        estado.respuestas[q.id] = inp.value;   // por ID ORIGINAL
        persistir();
        $$("#opciones .opcion").forEach(function (l) { l.classList.toggle("elegida", l.dataset.orig === inp.value); });
        actualizarAvance();
      });
    });
    var marcada = !!estado.marcadas[q.id], bm = $("#btnMarcar");
    bm.setAttribute("aria-pressed", String(marcada));
    bm.textContent = marcada ? "⚑ Marcada para revisar" : "Marcar para revisar";
  }

  function pintarDesarrollo(paso) {
    var d = paso.d;
    $("#desId").textContent = d.id + " · " + d.titulo.replace(/^B\d{2}\s*·\s*/, "");
    pintarRef($("#desRef"), d);
    $("#desTexto").textContent = d.consigna;
    var ta = $("#desRespuesta");
    ta.value = estado.desarrollos[d.id] || "";
    $("#desContador").textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + " palabras";
    var marcada = !!estado.marcadas[d.id], bm = $("#btnMarcarB");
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
    persistir(); pintarPaso();
  }

  /* ---------- clave docente (descifra el material docente) ---------- */
  function desbloquear(clave) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error("Este navegador no permite descifrar en este contexto (necesita https o localhost)."));
    }
    return fetch("docente-cifrado.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("No pude leer el material docente cifrado."); return r.json(); })
      .then(function (blob) {
        var enc = new TextEncoder();
        return crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveKey"]).then(function (base) {
          return crypto.subtle.deriveKey(
            { name: "PBKDF2", salt: b64bytes(blob.salt), iterations: blob.iter, hash: "SHA-256" },
            base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
        }).then(function (k) {
          var ct = b64bytes(blob.ct), tag = b64bytes(blob.tag), juntos = new Uint8Array(ct.length + tag.length);
          juntos.set(ct); juntos.set(tag, ct.length);
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64bytes(blob.iv), tagLength: 128 }, k, juntos);
        }).then(function (plano) {
          return JSON.parse(new TextDecoder().decode(plano));
        });
      })
      .catch(function (e) {
        throw new Error(e && e.name === "OperationError" ? "Clave docente incorrecta." : (e.message || "No pude desbloquear."));
      });
  }

  function intentarDesbloqueo() {
    var clave = $("#claveDocente").value;
    var msg = $("#gateMsg");
    if (!clave) { msg.className = "hint aviso-rojo"; msg.textContent = "Ingresá la clave docente."; return; }
    msg.className = "hint"; msg.textContent = "Verificando…";
    desbloquear(clave).then(function (sec) {
      SECRETO = sec;
      $("#claveDocente").value = "";
      msg.className = "hint"; msg.textContent = "✓ Clave correcta. Resumen, entrega y corrección habilitados.";
      $("#gate").hidden = true;
      $("#resumenContenido").hidden = false;
      $("#btnModoDocente").hidden = false;
      $("#docBaremo").textContent = sec.baremo || "";
      pintarResumen();
    }).catch(function (e) {
      msg.className = "hint aviso-rojo";
      msg.textContent = "✗ " + (e.message || "No pude desbloquear.");
    });
  }

  /* ---------- resumen ---------- */
  function pintarResumen() {
    var blancos = PASOS.filter(function (p) { return !respondida(p); }).map(function (p) { return p.id; });
    var marcadas = PASOS.filter(function (p) { return estado.marcadas[p.id]; }).map(function (p) { return p.id; });
    var box = $("#blancos");
    var avisoCondicion = estado.alumno.condicion ? "" :
      ' <b>Falta la condición de cursada</b> (Regular, Globalizador o Promovido): completala en la portada.';
    if (blancos.length) {
      box.hidden = false; box.className = "aviso fuerte";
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
        '</td><td class="estado ' + est + '">' + etiqueta + '</td><td><button type="button" data-ir="' + i + '">Ir</button></td></tr>';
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
      alumno: estado.alumno, iniciado: estado.iniciado,
      entregado: estado.entrega ? estado.entrega.entregado : ahora(),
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
    p.entregado = estado.entrega.entregado;
    p.comprobante = estado.entrega.comprobante;
    estado.payload = p;
    persistir();
    pintarEntrega(p);
    vista("entrega");
  }

  function pintarEntrega(p) {
    p = p || estado.payload || armarPayload();
    $("#comprobante").innerHTML =
      '<div class="comp"><span class="sello">✓ ENTREGA CONFIRMADA</span><dl>' +
      "<div><dt>Intento</dt><dd><code>" + esc(p.comprobante.id) + "</code></dd></div>" +
      "<div><dt>Huella de la entrega</dt><dd><code>" + esc(p.comprobante.hash) + "</code></dd></div>" +
      "<div><dt>Alumno/a</dt><dd>" + esc(p.alumno.nombre || "(sin nombre)") + "</dd></div>" +
      "<div><dt>Legajo</dt><dd>" + esc(p.alumno.legajo || "—") + "</dd></div>" +
      "<div><dt>Condición de cursada</dt><dd>" + esc(p.alumno.condicion || "—") + "</dd></div>" +
      "<div><dt>Comisión / equipo</dt><dd>" + esc(p.alumno.comision || "—") + "</dd></div>" +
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
      '<h3>Parte A</h3><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Ítem</th><th>Respuesta (ID original)</th></tr></thead><tbody>' +
      detalleA + "</tbody></table></div><h3>Parte B</h3><div class=\"tabla-scroll\"><table class=\"tabla\"><thead><tr><th>Consigna</th><th>Estado</th></tr></thead><tbody>" +
      detalleB + "</tbody></table></div>";
    pintarCorreccion(p);
    // ya entregado: los enlaces de referencia quedan activos
    if (PASOS[estado.indice]) {
      var paso = PASOS[estado.indice];
      pintarRef(paso.tipo === "A" ? $("#pregRef") : $("#desRef"), paso.tipo === "A" ? paso.q : paso.d);
    }
  }

  /* ---------- corrección visible al entregar (la autoriza el docente) ---------- */
  function pintarCorreccion(p) {
    var card = $("#cardCorreccion"), caja = $("#correccion");
    if (!SECRETO) {
      card.hidden = false;
      caja.innerHTML = '<div class="aviso">La corrección se muestra cuando el docente desbloquea con su clave.</div>';
      return;
    }
    card.hidden = false;
    var det = docCorregirA(p);
    var aciertos = det.filter(function (d) { return d.ok; }).length;
    var contestadas = det.filter(function (d) { return !!d.alumno; }).length;
    var blancas = det.length - contestadas;
    var puntosA = docPuntajeA(det);
    var bCompletas = EXAM.desarrollos.filter(function (d) {
      return ((p.desarrollos || {})[d.id] || "").trim().length > 0;
    }).length;

    var html = '<div class="nota">' +
      '<div><div class="big">' + aciertos + " / " + det.length + '</div><div class="lbl">Aciertos (Parte A)</div></div>' +
      '<div><div class="big">' + n2(puntosA) + " / " + PUNTAJE.parteA_total + '</div><div class="lbl">Puntos Parte A</div></div>' +
      '<div><div class="big">' + contestadas + " / " + det.length + '</div><div class="lbl">Respondidas</div></div>' +
      '<div><div class="big">' + bCompletas + " / " + EXAM.desarrollos.length + '</div><div class="lbl">Consignas B escritas</div></div>' +
      "</div>";
    html += '<div class="aviso calmo">Parte A: <b>' + aciertos + " acierto(s) × " + PUNTAJE.parteA_por_acierto +
      " = " + n2(puntosA) + " punto(s)</b> sobre " + PUNTAJE.parteA_total + ". " +
      (blancas ? "En blanco: " + blancas + ". " : "") +
      "La Parte B (" + PUNTAJE.parteB_total + " puntos, " + PUNTAJE.parteB_por_consigna +
      " por consigna) se puntúa con la rúbrica de 3 criterios desde <b>Modo docente</b>.</div>";

    html += '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>#</th><th>Ítem</th><th>Tema evaluado</th>' +
      "<th class='c'>Respuesta</th><th class='c'>Clave</th><th class='c'>Resultado</th></tr></thead><tbody>" +
      det.map(function (d) {
        var res = !d.alumno ? "○ en blanco" : (d.ok ? "✓ acierto" : "✗ error");
        var clase = d.ok ? "ok" : (d.alumno ? "bad" : "");
        return "<tr><td>" + d.n + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.tema || "") + "</td>" +
          "<td class='c'>" + (d.alumno || "—") + "</td><td class='c'>" + esc(d.correcta || "—") + "</td>" +
          "<td class='c " + clase + "'>" + res + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    html += "<h3>Parte B · lo que completó</h3><div class=\"tabla-scroll\"><table class=\"tabla\">" +
      "<thead><tr><th>Consigna</th><th>Tema</th><th>Estado</th></tr></thead><tbody>" +
      EXAM.desarrollos.map(function (d) {
        var t = ((p.desarrollos || {})[d.id] || "").trim();
        var pal = t ? t.split(/\s+/).length : 0;
        return "<tr><td>" + esc(d.id) + "</td><td>" + esc(d.tema || "") + "</td><td>" +
          (t ? "✓ escrita (" + pal + " palabras)" : "○ en blanco") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    html += '<div class="acciones"><button class="btn ghost chico" id="btnIrDocente">Puntuar la Parte B en Modo docente →</button></div>';
    caja.innerHTML = html;
    var b = $("#btnIrDocente");
    if (b) b.addEventListener("click", function () {
      vista("docente");
      if (SECRETO) { $("#docBaremo").textContent = SECRETO.baremo || ""; }
      docIngerir(JSON.stringify(p), "entrega actual");
    });
  }

  function descargarEntrega() {
    var p = estado.payload || armarPayload();
    var nombre = "entrega-" + EXAM.examenId + "-" + (p.alumno.legajo || "s-legajo") + "-" + p.comprobante.id + ".json";
    descargar(nombre, JSON.stringify(p, null, 2));
  }

  /* ---------- modo docente: corrección ---------- */
  function docCorregirA(payload) {
    var resp = payload.respuestas || {};
    return EXAM.preguntas.map(function (q) {
      var alumno = (resp[q.id] || "").toUpperCase();
      var correcta = ((SECRETO.clave || {})[q.id] || {}).letra;
      return { id: q.id, n: q.n, tema: q.tema, alumno: alumno, correcta: correcta, ok: alumno === correcta };
    });
  }
  function docPuntajeA(det) { return det.filter(function (d) { return d.ok; }).length * PUNTAJE.parteA_por_acierto; }
  function docPuntajeB(ent) {
    var r = ent.rubrica || {}, t = 0;
    EXAM.desarrollos.forEach(function (d) {
      var c = r[d.id] || [0, 0, 0];
      t += Number(c[0]) + Number(c[1]) + Number(c[2]);
    });
    return t;
  }

  function docIngerir(texto, origen) {
    var d;
    try { d = JSON.parse(texto); } catch (e) { docMensaje("No pude leer el JSON (" + origen + "): " + e.message, true); return; }
    if (!d || !d.respuestas) { docMensaje("El archivo " + origen + " no tiene el formato de entrega esperado.", true); return; }
    var ya = -1;
    ENTREGAS.forEach(function (e, i) {
      if (e.payload.comprobante && d.comprobante && e.payload.comprobante.id === d.comprobante.id) ya = i;
    });
    if (ya >= 0) {
      SEL = ya; docPintarEntrega(); docPintarListado();
      docMensaje("El intento " + d.comprobante.id + " ya estaba cargado: abro la corrección existente (no lo dupliqué).");
      return;
    }
    ENTREGAS.push({ payload: d, rubrica: {}, origen: origen });
    SEL = ENTREGAS.length - 1;
    docPintarEntrega(); docPintarListado();
    docMensaje("Corregida la entrega de " + ((d.alumno && d.alumno.nombre) || "(sin nombre)") + " (intento " + (d.comprobante && d.comprobante.id) + ").");
  }
  function docMensaje(t, malo) {
    $("#docMensajes").innerHTML = '<div class="aviso' + (malo ? " fuerte" : " calmo") + '">' + esc(t) + "</div>";
  }

  function docPintarEntrega() {
    var e = ENTREGAS[SEL];
    if (!e) { $("#docPanel").innerHTML = ""; return; }
    var det = docCorregirA(e.payload);
    var A = docPuntajeA(det), B = docPuntajeB(e), total = A + B;
    var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 6);
    var p = e.payload;

    var html = '<div class="card"><h2>Resultado</h2>' +
      '<div class="nota">' +
      '<div><div class="big">' + n2(A) + " / " + PUNTAJE.parteA_total + '</div><div class="lbl">Parte A</div></div>' +
      '<div><div class="big">' + n2(B) + " / " + PUNTAJE.parteB_total + '</div><div class="lbl">Parte B</div></div>' +
      '<div><div class="big">' + n2(total) + " / 10</div><div class=\"lbl\">Nota</div></div>" +
      '<div><div class="big ' + (total >= aprob ? "ok" : "bad") + '">' + (total >= aprob ? "✓ Aprobado" : "✗ No aprobado") +
      '</div><div class="lbl">Corte ' + aprob + "</div></div></div>";
    html += "<p><b>" + esc((p.alumno && p.alumno.nombre) || "(sin nombre)") + "</b> · legajo " +
      esc((p.alumno && p.alumno.legajo) || "—") + " · condición <b>" + esc((p.alumno && p.alumno.condicion) || "—") +
      "</b> · " + esc((p.alumno && p.alumno.comision) || "—") + " · intento <code>" +
      esc((p.comprobante && p.comprobante.id) || "") + "</code> · huella <code>" +
      esc((p.comprobante && p.comprobante.hash) || "") + "</code> · entregado " +
      esc(p.entregado ? new Date(p.entregado).toLocaleString("es-AR") : "—") + "</p>";
    if (p.blancos && p.blancos.length) html += '<div class="aviso">En blanco: ' + esc(p.blancos.join(", ")) + "</div>";
    html += "</div>";

    html += '<div class="card"><h3>Parte A · ' + n2(A) + ' puntos</h3><div class="tabla-scroll"><table class="tabla">' +
      "<thead><tr><th>#</th><th>Ítem</th><th>Tema</th><th class='c'>Alumno</th><th class='c'>Clave</th><th class='c'>Resultado</th></tr></thead><tbody>" +
      det.map(function (d) {
        return "<tr><td>" + d.n + "</td><td>" + d.id + "</td><td>" + esc(d.tema || "") + "</td><td class='c'>" +
          (d.alumno || "—") + "</td><td class='c'>" + d.correcta + "</td><td class='c " + (d.ok ? "ok" : "bad") + "'>" +
          (d.ok ? "✓ acierto" : "✗ error") + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";

    html += '<div class="card"><h3>Parte B · ' + n2(B) + ' puntos (0,40 completo · 0,20 parcial · 0 incompleto por criterio)</h3>';
    EXAM.desarrollos.forEach(function (d) {
      var texto = (e.payload.desarrollos && e.payload.desarrollos[d.id]) || "";
      var r = e.rubrica[d.id] || [0, 0, 0];
      var crits = (SECRETO.rubricaB || {})[d.id] || ["Criterio 1", "Criterio 2", "Criterio 3"];
      html += '<div class="bloque"><b>' + esc(d.titulo) + '</b><div class="hint">' + esc(d.consigna) + "</div>" +
        '<div class="texto">' + (texto ? esc(texto) : "<i>en blanco</i>") + "</div>";
      crits.forEach(function (c, i) {
        html += '<div class="crit"><span>' + esc(c) + '</span><select data-id="' + d.id + '" data-c="' + i + '">' +
          [["0", "0 — falta o incorrecto"], ["0.2", "0,20 — parcial"], ["0.4", "0,40 — completo"]].map(function (o) {
            return '<option value="' + o[0] + '"' + (String(r[i]) === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
          }).join("") + "</select></div>";
      });
      var mod = (SECRETO.modelos || {})[d.id];
      if (mod) html += "<details><summary>Ver respuesta modelo (banco docente)</summary><div class='texto'>" + esc(mod) + "</div></details>";
      html += "</div>";
    });
    html += "</div>";
    $("#docPanel").innerHTML = html;
    $$("#docPanel select").forEach(function (s) {
      s.addEventListener("change", function () {
        var id = s.dataset.id, i = Number(s.dataset.c);
        var arr = e.rubrica[id] || [0, 0, 0];
        arr[i] = Number(s.value);
        e.rubrica[id] = arr;
        docPintarEntrega(); docPintarListado();
      });
    });
  }

  function docPintarListado() {
    if (!ENTREGAS.length) { $("#docListado").innerHTML = '<p class="hint">Todavía no hay entregas cargadas.</p>'; return; }
    var aprob = Number(SECRETO.aprobacion || 6);
    $("#docListado").innerHTML = '<div class="tabla-scroll"><table class="tabla">' +
      "<thead><tr><th>#</th><th>Alumno</th><th>Legajo</th><th>Condición</th><th>Intento</th><th class='c'>A</th><th class='c'>B</th><th class='c'>Nota</th><th class='c'>Estado</th><th class='c'>Ver</th></tr></thead><tbody>" +
      ENTREGAS.map(function (e, i) {
        var det = docCorregirA(e), A = docPuntajeA(det), B = docPuntajeB(e), t = A + B;
        return "<tr><td>" + (i + 1) + "</td><td>" + esc((e.payload.alumno && e.payload.alumno.nombre) || "(sin nombre)") +
          "</td><td>" + esc((e.payload.alumno && e.payload.alumno.legajo) || "—") + "</td><td>" +
          esc((e.payload.alumno && e.payload.alumno.condicion) || "—") + "</td><td>" +
          esc((e.payload.comprobante && e.payload.comprobante.id) || "") + "</td><td class='c'>" + n2(A) +
          "</td><td class='c'>" + n2(B) + "</td><td class='c'><b>" + n2(t) + "</b></td><td class='c " +
          (t >= aprob ? "ok" : "bad") + "'>" + (t >= aprob ? "✓ aprobado" : "✗ no aprobado") +
          "</td><td class='c'><button class='btn ghost chico' data-i='" + i + "'>abrir</button></td></tr>";
      }).join("") + "</tbody></table></div>";
    $$("#docListado button").forEach(function (b) {
      b.addEventListener("click", function () { SEL = Number(b.dataset.i); docPintarEntrega(); });
    });
  }

  function docExportarCsv() {
    var head = ["#", "Alumno", "Legajo", "Condicion", "Comision", "Intento", "Huella", "Entregado", "ParteA", "ParteB", "Nota", "Estado"]
      .concat(EXAM.preguntas.map(function (q) { return q.id; }))
      .concat(EXAM.desarrollos.map(function (d) { return d.id + "_puntaje"; }));
    var aprob = Number(SECRETO.aprobacion || 6);
    var filas = [head.join(";")];
    ENTREGAS.forEach(function (e, i) {
      var det = docCorregirA(e), A = docPuntajeA(det), B = docPuntajeB(e), t = A + B;
      var fila = [i + 1, (e.payload.alumno && e.payload.alumno.nombre) || "", (e.payload.alumno && e.payload.alumno.legajo) || "",
        (e.payload.alumno && e.payload.alumno.condicion) || "", (e.payload.alumno && e.payload.alumno.comision) || "",
        (e.payload.comprobante && e.payload.comprobante.id) || "", (e.payload.comprobante && e.payload.comprobante.hash) || "",
        e.payload.entregado || "", n2(A), n2(B), n2(t), t >= aprob ? "aprobado" : "no aprobado"]
        .concat(det.map(function (d) { return d.alumno + (d.ok ? "" : "(" + d.correcta + ")"); }))
        .concat(EXAM.desarrollos.map(function (d) {
          var r = e.rubrica[d.id] || [0, 0, 0];
          return n2(Number(r[0]) + Number(r[1]) + Number(r[2]));
        }));
      filas.push(fila.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";"));
    });
    descargar("correccion-final2026.csv", "\uFEFF" + filas.join("\n"), "text/csv;charset=utf-8");
  }

  function docExportarMd() {
    var aprob = Number(SECRETO.aprobacion || 6);
    var md = "# Corrección — " + EXAM.titulo + "\n\n";
    md += "Baremo: " + (SECRETO.baremo || "") + "\n\nClave: `" + (SECRETO.cadenaClave || "") + "`\n\n";
    md += "| # | Alumno | Legajo | Condición | Intento | Parte A | Parte B | Nota | Estado |\n|---|---|---|---|---|---|---|---|---|\n";
    ENTREGAS.forEach(function (e, i) {
      var det = docCorregirA(e), A = docPuntajeA(det), B = docPuntajeB(e), t = A + B;
      md += "| " + (i + 1) + " | " + ((e.payload.alumno && e.payload.alumno.nombre) || "(s/n)") + " | " +
        ((e.payload.alumno && e.payload.alumno.legajo) || "—") + " | " + ((e.payload.alumno && e.payload.alumno.condicion) || "—") + " | " +
        ((e.payload.comprobante && e.payload.comprobante.id) || "") + " | " + n2(A) + " | " + n2(B) + " | **" + n2(t) + "** | " +
        (t >= aprob ? "aprobado" : "no aprobado") + " |\n";
    });
    md += "\n## Detalle\n";
    ENTREGAS.forEach(function (e, i) {
      var det = docCorregirA(e);
      md += "\n### " + (i + 1) + ". " + ((e.payload.alumno && e.payload.alumno.nombre) || "(sin nombre)") + "\n\n";
      md += "| # | Ítem | Alumno | Clave | Resultado |\n|---|---|---|---|---|\n";
      det.forEach(function (d) { md += "| " + d.n + " | " + d.id + " | " + (d.alumno || "—") + " | " + d.correcta + " | " + (d.ok ? "✓" : "✗") + " |\n"; });
      EXAM.desarrollos.forEach(function (d) {
        var texto = (e.payload.desarrollos && e.payload.desarrollos[d.id]) || "";
        var r = e.rubrica[d.id] || [0, 0, 0];
        md += "\n**" + d.id + " — " + d.titulo + "** (puntaje " + n2(Number(r[0]) + Number(r[1]) + Number(r[2])) + "/1,20)\n\n> " +
          (texto ? texto.replace(/\n/g, "\n> ") : "_en blanco_") + "\n";
      });
    });
    descargar("informe-correccion-final2026.md", md, "text/markdown;charset=utf-8");
  }

  /* ---------- reloj ---------- */
  function arrancarReloj() {
    var chip = $("#chipReloj");
    function tick() {
      if (estado.entrega) { chip.textContent = "Entrega cerrada"; chip.className = "chip ok"; return; }
      var restante = DURACION_MIN * 60000 - (Date.now() - new Date(estado.iniciado).getTime());
      if (restante <= 0) { chip.textContent = "⏰ Tiempo cumplido — entregá ahora"; chip.className = "chip warn"; return; }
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
    if ($("#vista-examen").hidden) return;
    var k = (ev.key || "").toUpperCase();
    if (ev.key === "ArrowRight") { irA(estado.indice + 1); ev.preventDefault(); return; }
    if (ev.key === "ArrowLeft") { irA(estado.indice - 1); ev.preventDefault(); return; }
    if (k === "M" && !enTexto) { alternarMarca(); ev.preventDefault(); return; }
    if (LETRAS.indexOf(k) >= 0 && !enTexto && PASOS[estado.indice].tipo === "A") {
      var orig = ordenOpciones(PASOS[estado.indice].q)[LETRAS.indexOf(k)];
      if (orig) { estado.respuestas[PASOS[estado.indice].id] = orig; persistir(); pintarPaso(); }
      ev.preventDefault();
    }
  }

  /* ---------- inicio ---------- */
  function datosAlumno() {
    return {
      nombre: $("#alumnoNombre").value.trim(),
      legajo: $("#alumnoLegajo").value.trim(),
      comision: $("#alumnoComision").value.trim(),
      condicion: $("#alumnoCondicion") ? $("#alumnoCondicion").value : ""
    };
  }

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
      $("#btnDatos").hidden = false;
    }
    if (estado.entrega) { pintarEntrega(); vista("entrega"); }

    $("#btnEmpezar").addEventListener("click", function () {
      estado.alumno = datosAlumno();
      $("#btnDatos").hidden = false;
      persistir(); vista("examen"); pintarPaso();
    });
    $("#btnDatos").addEventListener("click", function () {
      $("#btnEmpezar").textContent = (respondidas() > 0 || estado.entrega) ? "Reanudar el examen" : "Comenzar el examen";
      vista("portada");
    });
    $("#btnAnterior").addEventListener("click", function () { irA(estado.indice - 1); });
    $("#btnSiguiente").addEventListener("click", function () { irA(estado.indice + 1); });
    $("#btnMarcar").addEventListener("click", alternarMarca);
    $("#btnMarcarB").addEventListener("click", alternarMarca);
    $("#btnResumen").addEventListener("click", function () {
      vista("resumen");
      if (SECRETO) { $("#gate").hidden = true; $("#resumenContenido").hidden = false; pintarResumen(); }
      else { $("#gate").hidden = false; $("#resumenContenido").hidden = true; $("#claveDocente").focus(); }
    });
    $("#btnDesbloquear").addEventListener("click", intentarDesbloqueo);
    $("#claveDocente").addEventListener("keydown", function (e) { if (e.key === "Enter") intentarDesbloqueo(); });
    $("#btnVolverExamen").addEventListener("click", function () { vista("examen"); pintarPaso(); });
    $("#btnConfirmar").addEventListener("click", confirmar);
    $("#btnDescargarJson").addEventListener("click", descargarEntrega);
    $("#btnCopiarComprobante").addEventListener("click", function () {
      var p = estado.payload || armarPayload();
      var txt = "Entrega " + EXAM.titulo + "\nIntento: " + p.comprobante.id + "\nHuella: " + p.comprobante.hash +
        "\nAlumno/a: " + (p.alumno.nombre || "") + "\nLegajo: " + (p.alumno.legajo || "") +
        "\nCondición: " + (p.alumno.condicion || "") +
        "\nRespondidas: " + p.comprobante.respondidas + "/" + p.comprobante.total + "\nEntregado: " + p.entregado;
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

    // modo docente
    $("#btnModoDocente").addEventListener("click", function () { vista("docente"); docPintarListado(); });
    $("#docVolver").addEventListener("click", function () {
      if (estado.entrega) { pintarEntrega(estado.payload); vista("entrega"); }
      else { vista("examen"); pintarPaso(); }
    });
    $("#btnVolverExamenEntrega").addEventListener("click", function () { vista("examen"); pintarPaso(); });
    $("#docCorregir").addEventListener("click", function () {
      if (!$("#docPegado").value.trim()) { docMensaje("Pegá primero el JSON de la entrega.", true); return; }
      docIngerir($("#docPegado").value, "pegado");
      $("#docPegado").value = "";
    });
    $("#docArchivo").addEventListener("change", function (ev) {
      Array.prototype.forEach.call(ev.target.files, function (f) {
        var r = new FileReader();
        r.onload = function () { docIngerir(r.result, f.name); };
        r.readAsText(f);
      });
      ev.target.value = "";
    });
    $("#docCsv").addEventListener("click", docExportarCsv);
    $("#docMd").addEventListener("click", docExportarMd);
    $("#docLimpiar").addEventListener("click", function () {
      if (!window.confirm("¿Vaciar el listado de entregas corregidas?")) return;
      ENTREGAS = []; SEL = -1; docPintarEntrega(); docPintarListado();
    });
    document.addEventListener("keydown", teclado);
    actualizarAvance();
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
