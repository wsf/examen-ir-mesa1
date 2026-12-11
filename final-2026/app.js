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
  var APP_VERSION = "pegado1";  // se muestra en el pie: sirve para saber si el navegador tiene la copia vieja
  var REF = cfg.referencias || {};
  var MODO = cfg.modo || "cerrada";
  var PUNTAJE = EXAM.puntaje || { parteA_total: 4, parteA_por_acierto: 0.2, parteB_total: 6, parteB_por_consigna: 1.2 };

  var SECRETO = null;        // material docente descifrado (solo en memoria)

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
  /* para mostrar en pantalla: en español el decimal va con coma (el CSV sigue usando n2) */
  function n2c(x) { return n2(x).replace(".", ","); }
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
      ["Fecha", cfg.fecha || "—"], ["Tiempo", "sin límite"],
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
    $("#pieTexto").textContent = EXAM.titulo + " · " + (EXAM.meta.institucion || "") + " · versión " + APP_VERSION;
    /* portada: cantidades y puntajes salen del examen compuesto, no de textos fijos */
    var nA = (EXAM.preguntas || []).length, nB = (EXAM.desarrollos || []).length;
    var elA = $("#tituloParteA"), elB = $("#tituloParteB"), hintA = $("#hintParteA");
    if (elA) elA.textContent = "Parte A · " + nA + " preguntas de opción múltiple (" + n2c(PUNTAJE.parteA_total) + " puntos)";
    if (hintA) hintA.textContent = "Una sola respuesta por pregunta. Cada acierto vale " + n2c(PUNTAJE.parteA_por_acierto) +
      ". Las opciones se muestran en orden distinto en cada intento: la letra que ves es la posición en pantalla.";
    if (elB) elB.textContent = "Parte B · " + nB + " consignas de desarrollo (" + n2c(PUNTAJE.parteB_total) + " puntos)";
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
  function contarPalabras(t) { return (t || "").trim() ? t.trim().split(/\s+/).length : 0; }

  function casoDeItem(q) {
    if (q.microcaso || !q.caso) return null;
    return EXAM.casos.filter(function (c) { return c.id === q.caso; })[0] || null;
  }

  function irA(i) {
    if (i < 0) i = 0;
    if (i > TOTAL - 1) i = TOTAL - 1;
    estado.indice = i; persistir();
    var el = document.getElementById("item-" + i);
    if (!el) return;
    try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); }
    el.classList.add("destello");
    setTimeout(function () { el.classList.remove("destello"); }, 1500);
  }

  /* Todas las preguntas en un mismo formulario: nada se pierde al moverse. */
  function pintarTodo() {
    var partes = [], casoVisto = {};
    PASOS.forEach(function (paso, i) {
      var esA = paso.tipo === "A";
      var id = paso.id;
      var q = esA ? paso.q : paso.d;
      var tema = q.tema || "";
      var marcada = !!estado.marcadas[id];
      partes.push('<div class="card item" id="item-' + i + '" data-id="' + esc(id) + '" tabindex="0">');
      var caso = esA ? casoDeItem(q) : null;
      if (caso) {
        var visto = !!casoVisto[caso.id];
        casoVisto[caso.id] = true;
        partes.push('<div class="caso' + (visto ? " repetido" : "") + '"><b>' + esc(caso.titulo) + "</b>" +
          (visto ? ' <span class="hint">(el mismo caso)</span>' : "<p>" + esc(caso.texto) + "</p>") + "</div>");
      }
      partes.push('<div class="encabezado"><span class="idq">' + (i + 1) + ". " + esc(id) +
        (esA ? "" : " · desarrollo") + "</span>" +
        (tema ? '<span class="chip">' + esc(tema) + "</span>" : "") +
        '<button type="button" class="btn ghost chico marca" data-id="' + esc(id) + '" aria-pressed="' + marcada + '">' +
        (marcada ? "⚑ Marcada para revisar" : "Marcar para revisar") + "</button></div>");
      partes.push('<div class="ref" data-ref="' + esc(id) + '" hidden></div>');
      partes.push('<p class="enunciado">' + esc(q.texto || q.consigna || "") + "</p>");
      if (esA) {
        partes.push('<fieldset class="opciones" data-id="' + esc(id) + '"><legend class="oculto">Opciones de respuesta</legend>');
        ordenOpciones(paso.q).forEach(function (orig, pos) {
          var elegida = estado.respuestas[id] === orig;
          partes.push('<label class="opcion' + (elegida ? " elegida" : "") + '" data-orig="' + orig + '">' +
            '<input type="radio" name="' + esc(id) + '" value="' + orig + '"' + (elegida ? " checked" : "") + ">" +
            '<span class="marca">' + LETRAS[pos] + ')</span><span>' + esc(paso.q.opciones[orig]) + "</span></label>");
        });
        partes.push("</fieldset>");
      } else {
        var t = estado.desarrollos[id] || "";
        partes.push('<label class="field">Tu respuesta' +
          '<textarea rows="10" data-des="' + esc(id) + '" placeholder="Desarrollá tu respuesta citando evidencia del TP (artefacto, ID o sección, versión o fecha)…">' +
          esc(t) + "</textarea></label>" +
          '<p class="hint"><span data-cont="' + esc(id) + '">' + contarPalabras(t) +
          " palabras</span> · Si el artefacto no está en la entrega, indicá el faltante y distinguí tu propuesta nueva de la evidencia disponible.</p>");
      }
      partes.push("</div>");
    });
    $("#items").innerHTML = partes.join("");

    $$("#items .opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var box = inp.closest(".opciones");
        estado.respuestas[box.dataset.id] = inp.value;
        persistir();
        $$(".opcion", box).forEach(function (l) { l.classList.toggle("elegida", l.dataset.orig === inp.value); });
        actualizarAvance();
      });
    });

    /* cada cuadro de desarrollo guarda en SU consigna (antes se pisaban) */
    $$("#items textarea[data-des]").forEach(function (ta) {
      ta.addEventListener("input", function () {
        var id = ta.dataset.des;
        estado.desarrollos[id] = ta.value;
        var c = document.querySelector('#items [data-cont="' + id + '"]');
        if (c) c.textContent = contarPalabras(ta.value) + " palabras";
        persistir();
        actualizarAvance();
      });
    });

    $$("#items .marca").forEach(function (b) {
      b.addEventListener("click", function () { alternarMarca(b.dataset.id); });
    });

    PASOS.forEach(function (paso) {
      var el = document.querySelector('#items .ref[data-ref="' + paso.id + '"]');
      if (el) pintarRef(el, paso.tipo === "A" ? paso.q : paso.d);
    });
    actualizarAvance();
  }

  function alternarMarca(id) {
    id = id || PASOS[estado.indice].id;
    if (estado.marcadas[id]) delete estado.marcadas[id]; else estado.marcadas[id] = true;
    persistir();
    var b = document.querySelector('#items .marca[data-id="' + id + '"]');
    if (b) {
      var m = !!estado.marcadas[id];
      b.setAttribute("aria-pressed", String(m));
      b.textContent = m ? "⚑ Marcada para revisar" : "Marcar para revisar";
    }
    actualizarAvance();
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
      msg.className = "hint"; msg.textContent = "✓ Clave correcta. Ya podés confirmar la entrega y ver la corrección.";
      $("#gate").hidden = true;
      $("#resumenContenido").hidden = false;
      if (estado.entrega) { pintarEntrega(estado.payload); vista("entrega"); }
      else { pintarResumen(); }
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
      box.innerHTML = "✓ Los " + TOTAL + " ítems tienen respuesta. " +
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
    /* llevar la vista a la corrección, que es lo que el docente va a mirar */
    var cardCorr = $("#cardCorreccion");
    if (cardCorr && !cardCorr.hidden) {
      try { cardCorr.scrollIntoView({ block: "start" }); } catch (e) { window.scrollTo(0, cardCorr.offsetTop); }
    }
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
  }

  /* ---------- corrección visible al entregar (la autoriza el docente) ---------- */
  function pintarCorreccion(p) {
    var card = $("#cardCorreccion"), caja = $("#correccion");
    if (!SECRETO) {
      card.hidden = false;
      caja.innerHTML = '<div class="aviso">La corrección se muestra cuando el docente ingresa su clave.</div>' +
        '<div class="acciones"><button class="btn" id="btnPedirClave">Ingresar clave docente y corregir</button></div>';
      var bp = $("#btnPedirClave");
      if (bp) bp.addEventListener("click", function () {
        vista("resumen");
        $("#gate").hidden = false; $("#resumenContenido").hidden = true;
        $("#claveDocente").focus();
      });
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
      '<div><div class="big">' + contestadas + " / " + det.length + '</div><div class="lbl">Respondidas</div></div>' +
      '<div><div class="big">' + bCompletas + " / " + EXAM.desarrollos.length + '</div><div class="lbl">Consignas B escritas</div></div>' +
      "</div>";
    html += '<div class="aviso calmo">Parte A: <b>' + aciertos + " acierto(s) × " + n2c(PUNTAJE.parteA_por_acierto) +
      " = " + n2c(puntosA) + " punto(s)</b> sobre " + PUNTAJE.parteA_total + ". " +
      (blancas ? "En blanco: " + blancas + ". " : "") +
      "La Parte B (" + n2c(PUNTAJE.parteB_total) + " puntos, " + n2c(PUNTAJE.parteB_por_consigna) +
      " por consigna) se puntúa más abajo con la rúbrica de 3 criterios.</div>";

    html += "<h3>Resultado de cada pregunta</h3>";
    html += '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>#</th><th>Ítem</th><th>Tema evaluado</th>' +
      "<th class='c'>Respuesta</th><th class='c'>Clave</th><th class='c'>Resultado</th></tr></thead><tbody>" +
      det.map(function (d) {
        var res = !d.alumno ? "○ en blanco" : (d.ok ? "✓ acierto" : "✗ error");
        var clase = d.ok ? "ok" : (d.alumno ? "bad" : "");
        return "<tr><td>" + d.n + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.tema || "") + "</td>" +
          "<td class='c'>" + (d.alumno || "—") + "</td><td class='c'>" + esc(d.correcta || "—") + "</td>" +
          "<td class='c " + clase + "'>" + res + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    html += "<h3>Parte B · puntaje con la rúbrica</h3>";
    var rub = (estado.entrega && estado.entrega.rubrica) || {};
    EXAM.desarrollos.forEach(function (d) {
      var t = ((p.desarrollos || {})[d.id] || "").trim();
      var pal = t ? t.split(/\s+/).length : 0;
      var r = rub[d.id] || [0, 0, 0];
      var crits = (SECRETO.rubricaB || {})[d.id] || ["Criterio 1", "Criterio 2", "Criterio 3"];
      html += '<div class="bloque"><b>' + esc(d.id) + " · " + esc(d.tema || "") + '</b> <span class="hint">' +
        (t ? "✓ escrita (" + pal + " palabras)" : "○ en blanco") + "</span>" +
        '<div class="texto">' + (t ? esc(t) : "<i>en blanco</i>") + "</div>";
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

    var B = docPuntajeB({ rubrica: rub });
    var total = puntosA + B;
    var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 6);
    var maxExamen = (PUNTAJE.parteA_total || 0) + (PUNTAJE.parteB_total || 0);
    var notaMC = PUNTAJE.parteA_total ? (puntosA / PUNTAJE.parteA_total) * 10 : 0;
    var notaB = PUNTAJE.parteB_total ? (B / PUNTAJE.parteB_total) * 10 : 0;
    var notaFinal = maxExamen ? (total / maxExamen) * 10 : 0;
    html += '<div class="nota">' +
      '<div><div class="big">' + n2c(notaMC) + ' / 10</div><div class="lbl">Nota múltiple choice</div></div>' +
      '<div><div class="big">' + n2c(notaB) + ' / 10</div><div class="lbl">Nota Parte B</div></div>' +
      '<div><div class="big">' + n2c(notaFinal) + ' / 10</div><div class="lbl">Nota final</div></div>' +
      '<div><div class="big ' + (notaFinal >= aprob ? "ok" : "bad") + '">' + (notaFinal >= aprob ? "✓ Aprobado" : "✗ No aprobado") +
      '</div><div class="lbl">Corte ' + n2c(aprob) + "</div></div></div>";
    html += '<p class="hint">Puntos: Parte A ' + n2c(puntosA) + " / " + n2c(PUNTAJE.parteA_total) +
      " (" + aciertos + " de " + det.length + " aciertos) · Parte B " + n2c(B) + " / " + n2c(PUNTAJE.parteB_total) +
      ". Cada nota es su parte llevada a 10; la nota final es el total (" + n2c(maxExamen) + " puntos) llevado a 10.</p>";
    html += '<div class="acciones"><button class="btn ghost" id="btnCsvEntrega">Exportar CSV</button>' +
      '<button class="btn ghost" id="btnMdEntrega">Informe .md</button>' +
      '<button class="btn ghost" id="btnImprimirCorr">Imprimir / PDF</button>' +
      '<button class="btn ghost" id="btnHtmlCorr">Descargar comprobante (HTML)</button></div>';
    caja.innerHTML = html;

    $$("#correccion select").forEach(function (s) {
      s.addEventListener("change", function () {
        if (!estado.entrega) estado.entrega = { entregado: p.entregado, comprobante: p.comprobante };
        if (!estado.entrega.rubrica) estado.entrega.rubrica = {};
        var arr = estado.entrega.rubrica[s.dataset.id] || [0, 0, 0];
        arr[Number(s.dataset.c)] = Number(s.value);
        estado.entrega.rubrica[s.dataset.id] = arr;
        persistir();
        pintarCorreccion(p);
      });
    });
    var b1 = $("#btnCsvEntrega"), b2 = $("#btnMdEntrega"), b3 = $("#btnImprimirCorr"), b4 = $("#btnHtmlCorr");
    if (b1) b1.addEventListener("click", docExportarCsv);
    if (b2) b2.addEventListener("click", docExportarMd);
    if (b3) b3.addEventListener("click", accionImprimir);
    if (b4) b4.addEventListener("click", descargarComprobanteHtml);
  }

  /* ---------- imprimir / comprobante imprimible ---------- */
  function enIframe() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  function documentoImprimible() {
    var p = estado.payload || armarPayload();
    var rub = (estado.entrega && estado.entrega.rubrica) || {};
    var corr = "";
    if (SECRETO) {
      var det = docCorregirA(p);
      var A = docPuntajeA(det);
      var B = docPuntajeB({ rubrica: rub });
      var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 6);
      var maxEx = (PUNTAJE.parteA_total || 0) + (PUNTAJE.parteB_total || 0);
      var notaFin = maxEx ? ((A + B) / maxEx) * 10 : 0;
      corr += "<h2>Corrección</h2><p class='nota'>Parte A: <b>" + n2c(A) + " / " + n2c(PUNTAJE.parteA_total) +
        "</b> (" + det.filter(function (d) { return d.ok; }).length + " aciertos de " + det.length +
        ") · Parte B: <b>" + n2c(B) + " / " + n2c(PUNTAJE.parteB_total) + "</b> · Nota final: <b>" +
        n2c(notaFin) + " / 10</b> — " + (notaFin >= aprob ? "APROBADO" : "NO APROBADO") + " (corte " + n2c(aprob) + ")</p>";
      corr += "<table><thead><tr><th>#</th><th>Ítem</th><th>Tema</th><th>Respuesta</th><th>Clave</th><th>Resultado</th></tr></thead><tbody>" +
        det.map(function (d) {
          return "<tr><td>" + d.n + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.tema || "") + "</td><td>" +
            (d.alumno || "—") + "</td><td>" + esc(d.correcta || "—") + "</td><td>" +
            (!d.alumno ? "en blanco" : (d.ok ? "acierto" : "error")) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    var detB = EXAM.desarrollos.map(function (d) {
      var t = ((p.desarrollos || {})[d.id] || "").trim();
      var r = rub[d.id] || [0, 0, 0];
      var punt = SECRETO ? " — puntaje " + n2c(Number(r[0]) + Number(r[1]) + Number(r[2])) + "/1,20" : "";
      return "<h3>" + esc(d.id) + " · " + esc(d.titulo) + punt + "</h3><p class='resp'>" +
        (t ? esc(t).replace(/\n/g, "<br>") : "<i>en blanco</i>") + "</p>";
    }).join("");
    return "<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'><title>" + esc(EXAM.titulo) + " — " +
      esc((p.alumno && p.alumno.nombre) || "entrega") + "</title><style>" +
      "body{font:13px/1.5 Helvetica,Arial,sans-serif;color:#16202b;margin:28px}" +
      "h1{font-size:18px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px;color:#12496b}" +
      "h3{font-size:13px;margin:12px 0 4px}.meta{color:#5b6a79;font-size:12px;margin:0 0 14px}" +
      "table{border-collapse:collapse;width:100%;font-size:12px;margin:6px 0}" +
      "th,td{border:1px solid #d6dee7;padding:4px 6px;text-align:left}th{background:#f1f6fa}" +
      ".nota{background:#f6fafd;border:1px solid #d9e8f4;border-radius:6px;padding:8px 10px}" +
      ".resp{white-space:pre-wrap;background:#fbfcfe;border:1px solid #d6dee7;border-radius:6px;padding:8px}" +
      "dl{display:grid;grid-template-columns:repeat(2,1fr);gap:2px 18px;font-size:12px;margin:0}" +
      "dt{font-weight:700;color:#5b6a79}dd{margin:0 0 4px}" +
      "@media print{body{margin:12mm}}" +
      "</style></head><body>" +
      "<h1>" + esc(EXAM.titulo) + "</h1>" +
      "<p class='meta'>" + esc(EXAM.meta.institucion || "") + " · " + esc(EXAM.meta.asignatura || "") + " · " +
      esc(EXAM.meta.examen || "") + " · Prof. " + esc(EXAM.meta.profesor || "") + "</p>" +
      "<h2>Datos y comprobante</h2><dl>" +
      "<div><dt>Alumno/a</dt><dd>" + esc(p.alumno.nombre || "(sin nombre)") + "</dd></div>" +
      "<div><dt>Legajo</dt><dd>" + esc(p.alumno.legajo || "—") + "</dd></div>" +
      "<div><dt>Condición de cursada</dt><dd>" + esc(p.alumno.condicion || "—") + "</dd></div>" +
      "<div><dt>Comisión / equipo</dt><dd>" + esc(p.alumno.comision || "—") + "</dd></div>" +
      "<div><dt>Intento</dt><dd>" + esc(p.comprobante.id) + "</dd></div>" +
      "<div><dt>Huella</dt><dd>" + esc(p.comprobante.hash) + "</dd></div>" +
      "<div><dt>Entregado</dt><dd>" + esc(new Date(p.entregado).toLocaleString("es-AR")) + "</dd></div>" +
      "<div><dt>Respondidas</dt><dd>" + p.comprobante.respondidas + " de " + p.comprobante.total + "</dd></div>" +
      "</dl>" + corr + "<h2>Parte B · respuestas</h2>" + detB +
      "<p class='meta'>Generado el " + new Date().toLocaleString("es-AR") + " · documento local del prototipo sin servidor.</p>" +
      "</body></html>";
  }
  function descargarComprobanteHtml() {
    var p = estado.payload || armarPayload();
    descargar("comprobante-" + EXAM.examenId + "-" + (p.alumno.legajo || "s-legajo") + "-" + p.comprobante.id + ".html",
      documentoImprimible(), "text/html;charset=utf-8");
  }
  function accionImprimir() {
    if (!enIframe()) { window.print(); return; }
    descargarComprobanteHtml();
    var av = $("#avisoImpresion");
    if (av) {
      av.hidden = false;
      av.innerHTML = "⚠ El panel de vista previa bloquea el diálogo de impresión. Descargué el " +
        "<b>comprobante en HTML</b>: abrilo y usá Imprimir → Guardar como PDF. También podés abrir esta " +
        "página en una pestaña del navegador y usar «Imprimir / PDF».";
    } else {
      window.alert("Descargué el comprobante en HTML: abrilo y usá Imprimir → Guardar como PDF.");
    }
  }

  function descargarEntrega() {
    var p = estado.payload || armarPayload();
    var nombre = "entrega-" + EXAM.examenId + "-" + (p.alumno.legajo || "s-legajo") + "-" + p.comprobante.id + ".json";
    descargar(nombre, JSON.stringify(p, null, 2));
  }

  /* ---------- corrección: se hace al cerrar el examen ---------- */
  function entregaActual() {
    return { payload: estado.payload || armarPayload(), rubrica: (estado.entrega && estado.entrega.rubrica) || {} };
  }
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
    var r = (ent && ent.rubrica) || {}, t = 0;
    EXAM.desarrollos.forEach(function (d) {
      var c = r[d.id] || [0, 0, 0];
      t += Number(c[0]) + Number(c[1]) + Number(c[2]);
    });
    return t;
  }

  function docExportarCsv() {
    var e = entregaActual();
    var head = ["Alumno", "Legajo", "Condicion", "Comision", "Intento", "Huella", "Entregado", "Aciertos", "ParteA", "ParteB", "Nota", "Estado"]
      .concat(EXAM.preguntas.map(function (q) { return q.id; }))
      .concat(EXAM.desarrollos.map(function (d) { return d.id + "_puntaje"; }));
    var det = docCorregirA(e.payload);
    var A = docPuntajeA(det), B = docPuntajeB(e), t = A + B;
    var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 6);
    var fila = [(e.payload.alumno && e.payload.alumno.nombre) || "", (e.payload.alumno && e.payload.alumno.legajo) || "",
      (e.payload.alumno && e.payload.alumno.condicion) || "", (e.payload.alumno && e.payload.alumno.comision) || "",
      (e.payload.comprobante && e.payload.comprobante.id) || "", (e.payload.comprobante && e.payload.comprobante.hash) || "",
      e.payload.entregado || "", det.filter(function (d) { return d.ok; }).length, n2(A), n2(B), n2(t),
      t >= aprob ? "aprobado" : "no aprobado"]
      .concat(det.map(function (d) { return d.alumno + (d.ok ? "" : "(" + d.correcta + ")"); }))
      .concat(EXAM.desarrollos.map(function (d) {
        var r = e.rubrica[d.id] || [0, 0, 0];
        return n2(Number(r[0]) + Number(r[1]) + Number(r[2]));
      }));
    var csv = [head.join(";"), fila.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";")].join("\n");
    descargar("correccion-final2026.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
  }

  function docExportarMd() {
    var e = entregaActual();
    var det = docCorregirA(e.payload);
    var A = docPuntajeA(det), B = docPuntajeB(e), t = A + B;
    var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 6);
    var md = "# Corrección — " + EXAM.titulo + "\n\n";
    md += "Baremo: " + (SECRETO.baremo || "") + "\n\nClave: `" + (SECRETO.cadenaClave || "") + "`\n\n";
    md += "**" + ((e.payload.alumno && e.payload.alumno.nombre) || "(sin nombre)") + "** · legajo " +
      ((e.payload.alumno && e.payload.alumno.legajo) || "—") + " · condición " +
      ((e.payload.alumno && e.payload.alumno.condicion) || "—") + " · intento " +
      ((e.payload.comprobante && e.payload.comprobante.id) || "") + "\n\n";
    md += "| Parte A | Parte B | Nota | Estado |\n|---|---|---|---|\n";
    md += "| " + n2(A) + " | " + n2(B) + " | **" + n2(t) + "** | " + (t >= aprob ? "aprobado" : "no aprobado") + " |\n\n";
    md += "## Parte A (" + det.filter(function (d) { return d.ok; }).length + " aciertos de " + det.length + ")\n\n";
    md += "| # | Ítem | Tema | Respuesta | Clave | Resultado |\n|---|---|---|---|---|---|\n";
    det.forEach(function (d) {
      md += "| " + d.n + " | " + d.id + " | " + (d.tema || "") + " | " + (d.alumno || "—") + " | " + d.correcta +
        " | " + (!d.alumno ? "en blanco" : (d.ok ? "acierto" : "error")) + " |\n";
    });
    md += "\n## Parte B\n";
    EXAM.desarrollos.forEach(function (d) {
      var texto = (e.payload.desarrollos && e.payload.desarrollos[d.id]) || "";
      var r = e.rubrica[d.id] || [0, 0, 0];
      md += "\n**" + d.id + " — " + d.titulo + "** (puntaje " + n2(Number(r[0]) + Number(r[1]) + Number(r[2])) + "/1,20)\n\n> " +
        (texto ? texto.replace(/\n/g, "\n> ") : "_en blanco_") + "\n";
    });
    descargar("informe-correccion-final2026.md", md, "text/markdown;charset=utf-8");
  }

  /* ---------- teclado (A-D y M sobre la tarjeta enfocada) ---------- */
  function teclado(ev) {
    var t = ev.target || {};
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "")) return;
    if ($("#vista-examen").hidden) return;
    var act = document.activeElement;
    var card = act && act.closest ? act.closest(".item") : null;
    if (!card) return;
    var paso = PASOS[parseInt(card.id.replace("item-", ""), 10)];
    if (!paso) return;
    var k = (ev.key || "").toUpperCase();
    if (k === "M") { alternarMarca(paso.id); ev.preventDefault(); return; }
    if (LETRAS.indexOf(k) >= 0 && paso.tipo === "A") {
      var orig = ordenOpciones(paso.q)[LETRAS.indexOf(k)];
      if (orig) {
        estado.respuestas[paso.id] = orig; persistir();
        var box = document.querySelector('#items .opciones[data-id="' + paso.id + '"]');
        if (box) {
          $$(".opcion", box).forEach(function (l) { l.classList.toggle("elegida", l.dataset.orig === orig); });
          var inp = box.querySelector('input[value="' + orig + '"]');
          if (inp) inp.checked = true;
        }
        actualizarAvance();
      }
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
      persistir(); vista("examen");
    });
    $("#btnDatos").addEventListener("click", function () {
      $("#btnEmpezar").textContent = (respondidas() > 0 || estado.entrega) ? "Reanudar el examen" : "Comenzar el examen";
      vista("portada");
    });
    $("#btnResumen").addEventListener("click", function () {
      vista("resumen");
      if (SECRETO) { $("#gate").hidden = true; $("#resumenContenido").hidden = false; pintarResumen(); }
      else { $("#gate").hidden = false; $("#resumenContenido").hidden = true; $("#claveDocente").focus(); }
    });
    $("#btnDesbloquear").addEventListener("click", intentarDesbloqueo);
    $("#claveDocente").addEventListener("keydown", function (e) { if (e.key === "Enter") intentarDesbloqueo(); });
    $("#btnVolverExamen").addEventListener("click", function () { vista("examen"); });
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
    $("#btnImprimir").addEventListener("click", accionImprimir);
    $("#btnComprobanteHtml").addEventListener("click", descargarComprobanteHtml);
    $("#btnReiniciar").addEventListener("click", function () {
      if (!window.confirm("¿Borrar el borrador de este navegador y empezar un intento nuevo?")) return;
      localStorage.removeItem(LS);
      location.reload();
    });

    $("#btnVolverExamenEntrega").addEventListener("click", function () { vista("examen"); });
    if (enIframe() && $("#avisoImpresion")) {
      $("#avisoImpresion").hidden = false;
      $("#avisoImpresion").innerHTML = "⚠ Estás viendo el examen dentro del panel de vista previa: " +
        "el diálogo de impresión puede estar bloqueado. Usá <b>«Descargar comprobante (HTML)»</b>, o abrí " +
        "esta página en una pestaña del navegador y usá «Imprimir / PDF».";
    }
    document.addEventListener("keydown", teclado);
    montarBloqueoPegado();
    pintarTodo();
    actualizarAvance();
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

  document.addEventListener("DOMContentLoaded", iniciar);
})();
