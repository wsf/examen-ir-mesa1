/* Final integrador 2026 · lógica del alumno y corrección docente
   - Parte A: 13 de opción múltiple (3 puntos cada una)
   - Parte B: 5 de completar y asociar (2 términos x 1,5 + 2 asociaciones x 1)
   - Parte C: 6 etapas, con los datos previos a la vista (6 puntos cada una)
   - Parte D: afirmaciones verdaderas y falsas (5 preguntas x 2 puntos, marcando las dos verdaderas)
   Total 110 puntos. La clave viaja cifrada y se descifra en el navegador del profesor. */
(function () {
  "use strict";

  var EXAM = window.EXAM;
  var LS = "ir-examen2:estado";
  var LETRAS = ["A", "B", "C", "D"];
  var cfg = EXAM.config || {};
  var APP_VERSION = "e2-13";
  var SECRETO = null;

  var ITEMS_A = EXAM.parteA.map(function (q) { return q.id; });
  var ITEMS_B = EXAM.parteB.map(function (b) { return b.id; });
  var ITEMS_C = EXAM.parteC.etapas.map(function (e) { return e.id; });
  var ITEMS_D = ((EXAM.parteD || {}).preguntas || []).map(function (q) { return q.id; });
  var TOTAL = ITEMS_A.length + ITEMS_B.length + ITEMS_C.length + ITEMS_D.length;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function contarPalabras(t) { return (t || "").trim() ? (t || "").trim().split(/\s+/).length : 0; }
  function tieneTexto(t) { return !!(t || "").replace(/\s+/g, "").length; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s == null ? "" : s).trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  }
  function ahora() { return new Date().toISOString(); }
  function n2c(x) { return (Math.round(x * 100) / 100).toFixed(2).replace(".", ","); }

  /* ---------- estado ---------- */
  function nuevo() {
    return {
      intento: "E2-" + Date.now().toString(36).toUpperCase(),
      iniciado: ahora(),
      alumno: { nombre: "", legajo: "", comision: "", condicion: "" },
      respuestas: {},     // A y C: id -> letra
      completar: {},      // B: "B1-I" -> término
      asociar: {},        // B: "B1-I" -> "a" | "b"
      dMarcas: {},        // D: id de pregunta -> ["A","C"] (las dos verdaderas marcadas)
      etapa: 0,           // etapa visible de la parte C
      entregado: null
    };
  }
  function cargar() { try { var v = localStorage.getItem(LS); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  /* ?reiniciar=1 borra el intento guardado: para el próximo alumno en la misma máquina
     y para empezar de cero al probar. */
  try {
    if (/[?&]reiniciar=1/.test(location.search)) {
      localStorage.removeItem(LS);
      history.replaceState(null, "", location.pathname);
    }
  } catch (e) {}

  /* El estado guardado puede venir de una versión anterior: se fusiona con los valores
     por defecto para que ninguna clave nueva falte. */
  var estado = (function () {
    var base = nuevo(), guardado = cargar();
    if (!guardado) return base;
    for (var k in guardado) if (Object.prototype.hasOwnProperty.call(guardado, k)) base[k] = guardado[k];
    if (!base.dMarcas) base.dMarcas = {};
    return base;
  })();
  function persistir() {
    try {
      localStorage.setItem(LS, JSON.stringify(estado));
      var c = $("#chipGuardado");
      if (c) { c.textContent = "Guardado " + new Date().toLocaleTimeString("es-AR"); }
    } catch (e) {}
  }

  /* ---------- avance ---------- */
  function respondidaA(id) { return !!estado.respuestas[id]; }
  function respondidaB(id) {
    var b = EXAM.parteB.filter(function (x) { return x.id === id; })[0];
    return b.espacios.every(function (e) {
      return !!(estado.completar[id + "-" + e.id] || "").trim() && !!estado.asociar[id + "-" + e.id];
    });
  }
  function respondidaC(id) { return !!estado.respuestas[id]; }
  function respondidaD(id) { return (estado.dMarcas[id] || []).length === 2; }
  function respondidas() {
    return ITEMS_A.filter(respondidaA).length + ITEMS_B.filter(respondidaB).length +
      ITEMS_C.filter(respondidaC).length + ITEMS_D.filter(respondidaD).length;
  }
  function actualizarAvance() {
    var n = respondidas();
    $("#chipAvance").textContent = n + " de " + TOTAL + " respondidas";
    $("#progBar").style.width = (n / TOTAL * 100) + "%";
    var bar = $(".prog"); if (bar) bar.setAttribute("aria-valuenow", String(n));
    $("#chipA").textContent = ITEMS_A.filter(respondidaA).length + "/" + ITEMS_A.length;
    $("#chipB").textContent = ITEMS_B.filter(respondidaB).length + "/" + ITEMS_B.length;
    $("#chipC").textContent = ITEMS_C.filter(respondidaC).length + "/" + ITEMS_C.length;
    var chD = $("#chipD"); if (chD) chD.textContent = ITEMS_D.filter(respondidaD).length + "/" + ITEMS_D.length;
    pintarPasos();
  }

  /* ---------- cabecera ---------- */
  function pintarCabecera() {
    var m = EXAM.meta || {};
    $("#sub").textContent = (m.institucion || "") + " · " + (m.carrera || "");
    var filas = [["Asignatura", m.asignatura], ["Examen", m.examen], ["Curso", m.curso],
      ["Profesor", m.profesor], ["Sede", m.sede], ["Turno", m.turno],
      ["Fecha", cfg.fecha], ["Duración", (cfg.duracion_min || 0) + " min"],
      ["Aprobación", n2c(cfg.puntaje_aprobacion || 60) + " de " + (cfg.puntaje_total || 100) + " puntos"]];
    $("#meta").innerHTML = filas.filter(function (f) { return f[1]; }).map(function (f) {
      return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>";
    }).join("");
    $("#consignaTxt").textContent = EXAM.consigna || "";
    $("#partesResumen").innerHTML = EXAM.partes.map(function (p) {
      return '<div class="banco"><b>' + esc(p.titulo) + "</b> — " + p.puntos + " puntos<br>" +
        '<span class="hint">' + esc(p.ayuda) + "</span></div>";
    }).join("");
    $("#ayudaA").textContent = EXAM.partes[0].ayuda;
    $("#ayudaB").textContent = EXAM.partes[1].ayuda;
    $("#ayudaC").textContent = EXAM.partes[2].ayuda;
    $("#casoIntro").innerHTML = "<b>" + esc(EXAM.parteC.titulo) + "</b><br>" + esc(EXAM.parteC.intro);
    $("#pieTexto").textContent = EXAM.titulo + " · Prof. " + (m.profesor || "") + " — " + (m.institucion || "") +
      " · versión " + APP_VERSION;
  }

  /* ---------- parte A ---------- */
  function pintarA() {
    $("#itemsA").innerHTML = EXAM.parteA.map(function (q) {
      return '<div class="card item" id="item-' + q.id + '" tabindex="0" data-parte="A">' +
        '<div class="encabezado"><span class="idq">' + esc(q.id) + '</span>' +
        '<span class="chip">' + esc(q.clase) + "</span></div>" +
        '<p class="enunciado">' + esc(q.texto) + "</p>" +
        '<fieldset class="opciones" data-id="' + esc(q.id) + '"><legend class="oculto">Opciones</legend>' +
        LETRAS.map(function (L) {
          var el = estado.respuestas[q.id] === L;
          return '<label class="opcion' + (el ? " elegida" : "") + '" data-letra="' + L + '">' +
            '<input type="radio" name="' + esc(q.id) + '" value="' + L + '"' + (el ? " checked" : "") + ">" +
            '<span class="marca">' + L + ')</span><span>' + esc(q.opciones[L]) + "</span></label>";
        }).join("") + "</fieldset></div>";
    }).join("");

    $$("#itemsA .opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var box = inp.closest(".opciones");
        estado.respuestas[box.dataset.id] = inp.value;
        persistir();
        $$(".opcion", box).forEach(function (l) { l.classList.toggle("elegida", l.dataset.letra === inp.value); });
        actualizarAvance();
      });
    });
  }

  /* ---------- parte B ---------- */
  function cerrarCombos() {
    $$("#itemsB .combo-panel").forEach(function (p) { p.hidden = true; });
    $$("#itemsB .combo-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }

  /* Lo que muestra el combo cerrado: el ejemplo asociado, completo. */
  function textoAsociado(b, k) {
    var id = estado.asociar[k];
    if (!id) return "ejemplo…";
    var e = (b.ejemplos || []).filter(function (x) { return x.id === id; })[0];
    return e ? e.id + ") " + e.texto : id + ")";
  }

  function pintarB() {
    $("#itemsB").innerHTML = EXAM.parteB.map(function (b) {
      var opts = b.ejemplos.map(function (e) { return '<option value="">—</option><option value="' + e.id + '">' + e.id + ")</option>"; }).join("");
      return '<div class="card item" id="item-' + b.id + '" tabindex="0" data-parte="B">' +
        '<div class="encabezado"><span class="idq">' + esc(b.id) + '</span><span class="chip">' + esc(b.clase) + "</span></div>" +
        '<div class="banco"><b>Banco de términos:</b> ' + esc(b.banco.join(" · ")) + "</div>" +
        b.espacios.map(function (e) {
          var k = b.id + "-" + e.id;
          return '<div class="espacio">' +
            "<span><b>" + e.id + ".</b> " + esc(e.texto) + "</span>" +
            '<input type="text" list="banco-' + b.id + '" data-completar="' + k + '" placeholder="término" value="' +
            esc(estado.completar[k] || "") + '">' +
            '<div class="combo"><button type="button" class="combo-btn" data-asociar-btn="' + k + '"' +
              ' aria-haspopup="listbox" aria-expanded="false" title="Elegí el ejemplo que corresponde">' +
              '<span class="combo-txt' + (estado.asociar[k] ? "" : " vacio") + '">' + textoAsociado(b, k) + "</span>" +
              '<span class="combo-flecha" aria-hidden="true">▾</span></button>' +
              '<div class="combo-panel" role="listbox" hidden>' +
              '<button type="button" role="option" data-val=""' + (estado.asociar[k] ? "" : ' aria-selected="true"') +
              ">— sin asociar —</button>" +
              b.ejemplos.map(function (x) {
                return '<button type="button" role="option" data-val="' + x.id + '"' +
                  (estado.asociar[k] === x.id ? ' aria-selected="true"' : "") + "><b>" + x.id + ")</b> " +
                  esc(x.texto) + "</button>";
              }).join("") + "</div></div></div>";
        }).join("") +
        '<datalist id="banco-' + b.id + '">' + b.banco.map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + "</datalist>" +
        '<ul class="ejemplos">' + b.ejemplos.map(function (e) { return "<li><b>" + e.id + ")</b> " + esc(e.texto) + "</li>"; }).join("") + "</ul>" +
        "</div>";
    }).join("");

    $$("#itemsB input[data-completar]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        estado.completar[inp.dataset.completar] = inp.value;
        persistir(); actualizarAvance();
      });
    });
    $$("#itemsB .combo-btn").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var panel = btn.nextElementSibling;
        var estabaAbierto = !panel.hidden;
        cerrarCombos();
        if (!estabaAbierto) {
          panel.hidden = false;
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
    $$("#itemsB .combo-panel button").forEach(function (op) {
      op.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var combo = op.closest(".combo");
        var btn = combo.querySelector(".combo-btn");
        var k = btn.dataset.asociarBtn;
        estado.asociar[k] = op.dataset.val;
        $$("button", combo.querySelector(".combo-panel")).forEach(function (o) {
          o.setAttribute("aria-selected", o === op ? "true" : "false");
        });
        var txt = combo.querySelector(".combo-txt");
        txt.textContent = op.textContent.replace(/\s+/g, " ").trim();
        txt.classList.toggle("vacio", !op.dataset.val);
        cerrarCombos();
        persistir(); actualizarAvance();
      });
    });
  }

  /* ---------- parte C ---------- */
  function pintarPasos() {
    $("#pasosC").innerHTML = EXAM.parteC.etapas.map(function (e, i) {
      return '<button type="button" data-etapa="' + i + '" title="Ir a ' + esc(e.id) + '"' +
        (respondidaC(e.id) ? ' class="respondida"' : "") + ">" + (i + 1) + "</button>";
    }).join("");
    $$("#pasosC button").forEach(function (b) {
      b.addEventListener("click", function () { irEtapa(parseInt(b.dataset.etapa, 10)); });
    });
  }

  /* Todas las etapas de la parte C en la misma página, en orden. */
  function pintarC() {
    var etapas = EXAM.parteC.etapas;
    $("#etapaC").innerHTML = etapas.map(function (e, i) {
      return '<div class="card item" id="item-' + e.id + '" tabindex="0" data-parte="C">' +
        '<div class="encabezado"><span class="idq">' + esc(e.id) + " · etapa " + (i + 1) + " de " + etapas.length +
        '</span><span class="chip">' + esc(e.clase) + "</span></div>" +
        (e.situacion ? '<div class="banco"><b>Datos nuevos:</b> ' + esc(e.situacion) + "</div>" : "") +
        '<p class="enunciado">' + esc(e.pregunta) + "</p>" +
        '<fieldset class="opciones" data-id="' + esc(e.id) + '"><legend class="oculto">Opciones</legend>' +
        LETRAS.map(function (L) {
          var el = estado.respuestas[e.id] === L;
          return '<label class="opcion' + (el ? " elegida" : "") + '" data-letra="' + L + '">' +
            '<input type="radio" name="' + esc(e.id) + '" value="' + L + '"' + (el ? " checked" : "") + ">" +
            '<span class="marca">' + L + ')</span><span>' + esc(e.opciones[L]) + "</span></label>";
        }).join("") + "</fieldset></div>";
    }).join("");

    $$("#etapaC .opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var box = inp.closest(".opciones");
        estado.respuestas[box.dataset.id] = inp.value;
        persistir();
        $$(".opcion", box).forEach(function (l) { l.classList.toggle("elegida", l.dataset.letra === inp.value); });
        actualizarAvance();
      });
    });
  }

  function irEtapa(i) {
    var e = EXAM.parteC.etapas[i];
    if (!e) return;
    var el = document.getElementById("item-" + e.id);
    if (!el) return;
    try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { el.scrollIntoView(); }
    el.classList.add("destello");
    setTimeout(function () { el.classList.remove("destello"); }, 1500);
  }

  /* ---------- parte D · afirmaciones verdaderas y falsas ---------- */
  function pintarD() {
    var D = EXAM.parteD;
    if (!D) return;
    $("#ayudaD").textContent = D.instruccion;
    $("#consignaD").innerHTML = "<b>" + esc(D.titulo) + "</b> (" + D.puntos + " puntos · " +
      D.preguntas.length + " preguntas de " + D.por_pregunta + ")<br>" + esc(D.instruccion);

    $("#itemsD").innerHTML = D.preguntas.map(function (q, i) {
      var marcadas = estado.dMarcas[q.id] || [];
      return '<div class="card item" id="item-' + q.id + '" tabindex="0" data-parte="D">' +
        '<div class="encabezado"><span class="idq">' + (i + 1) + ". " + esc(q.id) + "</span>" +
        '<span class="chip">' + esc(q.clase) + "</span>" +
        '<span class="chip pts">' + D.por_pregunta + " puntos</span></div>" +
        '<p class="enunciado">' + esc(q.enunciado) + "</p>" +
        '<p class="hint">Marcá <b>las dos verdaderas</b> (hay exactamente dos).</p>' +
        '<fieldset class="opciones" data-id="' + esc(q.id) + '"><legend class="oculto">Afirmaciones</legend>' +
        LETRAS.map(function (L) {
          var el = marcadas.indexOf(L) >= 0;
          return '<label class="opcion' + (el ? " elegida" : "") + '" data-letra="' + L + '">' +
            '<input type="checkbox" value="' + L + '"' + (el ? " checked" : "") + ">" +
            '<span class="marca">' + L + ')</span><span>' + esc(q.opciones[L]) + "</span></label>";
        }).join("") + "</fieldset>" +
        '<p class="hint"><span data-cd2="' + q.id + '">' + marcadas.length + " de 2 marcadas</span></p></div>";
    }).join("");

    $$("#itemsD .opciones input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var box = inp.closest(".opciones"), id = box.dataset.id;
        var marcadas = (estado.dMarcas[id] || []).slice();
        var i = marcadas.indexOf(inp.value);
        if (inp.checked) {
          if (i < 0) marcadas.push(inp.value);
          if (marcadas.length > 2) {           // solo dos verdaderas
            inp.checked = false;
            window.alert("En cada pregunta hay exactamente DOS afirmaciones verdaderas. Desmarcá una antes de marcar otra.");
            return;
          }
        } else if (i >= 0) {
          marcadas.splice(i, 1);
        }
        estado.dMarcas[id] = marcadas;
        persistir();
        $$(".opcion", box).forEach(function (l) { l.classList.toggle("elegida", marcadas.indexOf(l.dataset.letra) >= 0); });
        var c = document.querySelector('#itemsD [data-cd2="' + id + '"]');
        if (c) c.textContent = marcadas.length + " de 2 marcadas";
        actualizarAvance();
      });
    });
  }

  /* ---------- vistas ---------- */
  function vista(nombre) {
    ["portada", "examen", "resumen", "entrega"].forEach(function (v) {
      var el = $("#vista-" + v); if (el) el.hidden = (v !== nombre);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- resumen ---------- */
  function pintarResumen() {
    var filas = [];
    EXAM.parteA.forEach(function (q) {
      filas.push({ id: q.id, parte: "A · múltiple", ok: respondidaA(q.id), ir: "A" });
    });
    EXAM.parteB.forEach(function (b) {
      filas.push({ id: b.id, parte: "B · completar", ok: respondidaB(b.id), ir: "B" });
    });
    EXAM.parteC.etapas.forEach(function (e) {
      filas.push({ id: e.id, parte: "C · etapa", ok: respondidaC(e.id), ir: "C" });
    });
    ITEMS_D.forEach(function (id, i) {
      filas.push({ id: "D" + (i + 1), parte: "D · cierre del TP", ok: respondidaD(id), ir: "D" + id });
    });
    var blancos = filas.filter(function (f) { return !f.ok; }).map(function (f) { return f.id; });
    var box = $("#blancos");
    box.hidden = false;
    if (blancos.length) {
      box.className = "aviso fuerte";
      box.innerHTML = "⚠ Hay <b>" + blancos.length + " ítem(s) sin completar</b>: " + blancos.join(", ") + ".";
    } else {
      box.className = "aviso calmo";
      box.innerHTML = "✓ Los " + TOTAL + " ítems están completos.";
    }
    $("#tablaResumen").innerHTML = filas.map(function (f, i) {
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(f.id) + "</td><td>" + esc(f.parte) + "</td>" +
        '<td class="estado ' + (f.ok ? "respondida" : "blanco") + '">' + (f.ok ? "✓ Respondida" : "○ En blanco") + "</td>" +
        '<td><button type="button" data-ir="' + esc(f.ir) + '" data-id="' + esc(f.id) + '">Ir</button></td></tr>';
    }).join("");
    $$("#tablaResumen button").forEach(function (b) {
      b.addEventListener("click", function () {
        vista("examen");
        if (b.dataset.ir === "C") {
          var i = ITEMS_C.indexOf(b.dataset.id);
          if (i >= 0) irEtapa(i);
        } else if (String(b.dataset.ir).indexOf("D") === 0) {
          var el3 = document.getElementById("item-" + b.dataset.ir.slice(1));
          if (el3) { try { el3.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el3.scrollIntoView(); }
            el3.classList.add("destello"); setTimeout(function () { el3.classList.remove("destello"); }, 1500); }
        } else {
          var el = document.getElementById("item-" + b.dataset.id);
          if (el) { try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); }
            el.classList.add("destello"); setTimeout(function () { el.classList.remove("destello"); }, 1500); }
        }
      });
    });
  }

  /* ---------- entrega y código ---------- */
  function b64(str) { return btoa(unescape(encodeURIComponent(str))).replace(/=+$/, ""); }

  function armarPayload() {
    var blancos = [];
    EXAM.parteA.forEach(function (q) { if (!respondidaA(q.id)) blancos.push(q.id); });
    EXAM.parteB.forEach(function (b) { if (!respondidaB(b.id)) blancos.push(b.id); });
    EXAM.parteC.etapas.forEach(function (e) { if (!respondidaC(e.id)) blancos.push(e.id); });
    ITEMS_D.forEach(function (id, i) { if (!respondidaD(id)) blancos.push("D" + (i + 1)); });
    return {
      v: 2, examen: "IR-EXAMEN2-FIZZ", titulo: EXAM.titulo, intento: estado.intento,
      alumno: estado.alumno, iniciado: estado.iniciado, entregado: ahora(),
      respuestas: estado.respuestas, completar: estado.completar, asociar: estado.asociar,
      parte_d: ITEMS_D.map(function (id) {
        return { id: id, marcadas: (estado.dMarcas[id] || []).slice() };
      }),
      blancos: blancos, respondidas: TOTAL - blancos.length, total: TOTAL
    };
  }

  function codigoDe(p) {
    return "IR2-" + b64(JSON.stringify({
      v: 2, examen: p.examen, alumno: p.alumno, respuestas: p.respuestas,
      completar: p.completar, asociar: p.asociar, parte_d: p.parte_d,
      fecha: (p.entregado || "").slice(0, 10)
    }));
  }

  function confirmar() {
    var p = armarPayload();
    if (p.blancos.length) {
      if (!window.confirm("Hay " + p.blancos.length + " ítem(s) sin completar: " + p.blancos.join(", ") +
        ".\n\n¿Confirmás la entrega igual?")) { pintarResumen(); return; }
    }
    estado.entregado = estado.entregado || p.entregado;
    p.entregado = estado.entregado;
    estado.payload = p;
    estado.codigo = codigoDe(p);
    persistir();
    pintarEntrega(p);
    vista("entrega");
    var ck = $("#cardClave");
    if (ck) { ck.hidden = false; try { ck.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {} }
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
      "<div><dt>Respondidas</dt><dd>" + p.respondidas + " de " + p.total + "</dd></div></dl></div>";
    var box = $("#codigoEntrega");
    box.hidden = false;
    box.innerHTML = "<b>Código de entrega</b> (el profesor lo usa para corregir):<br>" +
      '<code style="word-break:break-all">' + esc(c) + "</code>";
    $("#notaEntrega").innerHTML = "<b>Importante:</b> descargá el <b>JSON</b> o copiá el <b>código</b> y " +
      "envialo por el medio que indique la cátedra. El comprobante solo no alcanza.";
    pintarCorreccion(p);
  }

  /* ---------- clave docente y corrección ---------- */
  function b64bytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function desbloquear(clave) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error("Este navegador no permite descifrar en este contexto (necesita https o localhost)."));
    }
    return fetch("clave-cifrada.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("No pude leer la clave cifrada."); return r.json(); })
      .then(function (blob) {
        var enc = new TextEncoder();
        return crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveKey"]).then(function (base) {
          return crypto.subtle.deriveKey(
            { name: "PBKDF2", salt: b64bytes(blob.salt), iterations: blob.iter, hash: "SHA-256" },
            base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
        }).then(function (k) {
          var ct = b64bytes(blob.ct), tag = b64bytes(blob.tag), j = new Uint8Array(ct.length + tag.length);
          j.set(ct); j.set(tag, ct.length);
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64bytes(blob.iv), tagLength: 128 }, k, j);
        }).then(function (plano) { return JSON.parse(new TextDecoder().decode(plano)); });
      })
      .catch(function (e) {
        throw new Error(e && e.name === "OperationError" ? "Clave docente incorrecta." : (e.message || "No pude desbloquear."));
      });
  }

  function intentarDesbloqueo() {
    var clave = $("#claveDocente").value, msg = $("#gateMsg");
    if (!clave) { msg.className = "hint aviso-rojo"; msg.textContent = "Ingresá la clave docente."; return; }
    msg.className = "hint"; msg.textContent = "Verificando…";
    desbloquear(clave).then(function (sec) {
      SECRETO = sec;
      $("#claveDocente").value = "";
      msg.className = "hint"; msg.textContent = "✓ Clave correcta.";
      var ck = $("#cardClave"); if (ck) ck.hidden = true;
      pintarCorreccion(estado.payload || armarPayload());
    }).catch(function (e) {
      msg.className = "hint aviso-rojo";
      msg.textContent = "✗ " + (e.message || "No pude desbloquear.");
    });
  }

  function corregirA(p) {
    return EXAM.parteA.map(function (q) {
      var alumno = (p.respuestas || {})[q.id] || "";
      var correcta = ((SECRETO.clave || {})[q.id] || {}).letra || "";
      return { id: q.id, clase: q.clase, alumno: alumno, correcta: correcta, ok: alumno === correcta, puntos: alumno === correcta ? 3 : 0 };
    });
  }
  function corregirB(p) {
    return EXAM.parteB.map(function (b) {
      var det = b.espacios.map(function (e) {
        var k = b.id + "-" + e.id;
        var termino = norm((p.completar || {})[k] || "");
        var esperado = norm(((SECRETO.claveB || {})[b.id] || {})[e.id + "_termino"] || "");
        var asoc = (p.asociar || {})[k] || "";
        var asocOk = asoc && asoc === ((SECRETO.claveB || {})[b.id] || {})[e.id + "_ejemplo"];
        return { id: e.id, texto: e.texto, alumno: (p.completar || {})[k] || "", esperado: ((SECRETO.claveB || {})[b.id] || {})[e.id + "_termino"] || "",
                 ok: termino === esperado && esperado !== "", asoc: asoc, asocOk: !!asocOk };
      });
      var puntos = det.reduce(function (a, d) { return a + (d.ok ? 1.5 : 0) + (d.asocOk ? 1 : 0); }, 0);
      return { id: b.id, clase: b.clase, detalle: det, puntos: puntos, completo: det.every(function (d) { return d.ok && d.asocOk; }) };
    });
  }
  function corregirC(p) {
    return EXAM.parteC.etapas.map(function (e) {
      var alumno = (p.respuestas || {})[e.id] || "";
      var correcta = ((SECRETO.clave || {})[e.id] || {}).letra || "";
      return { id: e.id, clase: e.clase, alumno: alumno, correcta: correcta, ok: alumno === correcta, puntos: alumno === correcta ? 6 : 0 };
    });
  }

  function pintarCorreccion(p) {
    var card = $("#cardCorreccion"), caja = $("#correccion");
    if (!SECRETO) {
      card.hidden = true;
      var ck = $("#cardClave");
      if (ck) ck.hidden = false;
      return;
    }
    card.hidden = false;
    var A = corregirA(p), B = corregirB(p), C = corregirC(p);
    var pa = A.reduce(function (s, d) { return s + d.puntos; }, 0);
    var pb = B.reduce(function (s, d) { return s + d.puntos; }, 0);
    var pc = C.reduce(function (s, d) { return s + d.puntos; }, 0);
    var total = pa + pb + pc;
    var aprob = Number(SECRETO.aprobacion || cfg.puntaje_aprobacion || 60);

    var pd = puntajeD(p);
    var totalD = total + pd;
    var html = '<div class="nota">' +
      "<div><div class=\"big\">" + n2c(pa) + " / 39</div><div class=\"lbl\">Parte A</div></div>" +
      "<div><div class=\"big\">" + n2c(pb) + " / 25</div><div class=\"lbl\">Parte B</div></div>" +
      "<div><div class=\"big\">" + n2c(pc) + " / 36</div><div class=\"lbl\">Parte C</div></div>" +
      "<div><div class=\"big\">" + n2c(pd) + " / 10</div><div class=\"lbl\">Parte D · V/F</div></div>" +
      "<div><div class=\"big\">" + n2c(total) + " / 100</div><div class=\"lbl\">A+B+C automático</div></div>" +
      "<div><div class=\"big\">" + n2c(totalD) + " / 110</div><div class=\"lbl\">Total del examen</div></div>" +
      '<div><div class="big ' + (totalD >= aprob ? "ok" : "bad") + '">' + (totalD >= aprob ? "✓ Aprobado" : "✗ No aprobado") +
      '</div><div class="lbl">Corte ' + n2c(aprob) + " (60 %)</div></div></div>";

    html += "<h3>Parte A · opción múltiple</h3><div class=\"tabla-scroll\"><table class=\"tabla correccion-tabla\">" +
      "<thead><tr><th>#</th><th>Ítem</th><th>Tema y clase</th><th class='c'>Alumno</th><th class='c'>Clave</th><th class='c'>Pts</th></tr></thead><tbody>" +
      A.map(function (d, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.clase) + "</td>" +
          "<td class='c'>" + (d.alumno || "—") + "</td><td class='c'>" + esc(d.correcta) + "</td>" +
          "<td class='c " + (d.ok ? "ok" : (d.alumno ? "bad" : "")) + "'>" + n2c(d.puntos) + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    html += "<h3>Parte B · completar y asociar</h3><div class=\"tabla-scroll\"><table class=\"tabla\">" +
      "<thead><tr><th>Ítem</th><th>Espacio</th><th>Alumno</th><th>Esperado</th><th class='c'>Término</th><th class='c'>Asociación</th></tr></thead><tbody>" +
      B.map(function (b) {
        return b.detalle.map(function (d) {
          return "<tr><td>" + esc(b.id) + "-" + d.id + "</td><td>" + esc(d.texto) + "</td><td>" + esc(d.alumno || "—") + "</td>" +
            "<td>" + esc(d.esperado) + "</td><td class='c " + (d.ok ? "ok" : "bad") + "'>" + (d.ok ? "1,5" : "0") + "</td>" +
            "<td class='c " + (d.asocOk ? "ok" : "bad") + "'>" + (d.asocOk ? "1" : "0") + " (" + esc(d.asoc || "—") + ")</td></tr>";
        }).join("");
      }).join("") + "</tbody></table></div>";

    html += "<h3>Parte C · simulación del TP</h3><div class=\"tabla-scroll\"><table class=\"tabla correccion-tabla\">" +
      "<thead><tr><th>#</th><th>Ítem</th><th>Tema y clase</th><th class='c'>Alumno</th><th class='c'>Clave</th><th class='c'>Pts</th></tr></thead><tbody>" +
      C.map(function (d, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.clase) + "</td>" +
          "<td class='c'>" + (d.alumno || "—") + "</td><td class='c'>" + esc(d.correcta) + "</td>" +
          "<td class='c " + (d.ok ? "ok" : (d.alumno ? "bad" : "")) + "'>" + n2c(d.puntos) + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    /* ---- Parte D: corrección automática ---- */
    var detD = corregirD(p);
    html += "<h3>Parte D · afirmaciones verdaderas y falsas</h3>";
    html += '<div class="aviso info">Se marca las dos verdaderas: 2 puntos si acierta las dos, 1 si acierta una, 0 si no acierta ninguna.</div>';
    html += '<div class="tabla-scroll"><table class="tabla correccion-tabla"><thead><tr><th>#</th><th>Ítem</th><th>Clase</th>' +
      "<th class='c'>Marcó</th><th class='c'>Verdaderas</th><th class='c'>Aciertos</th><th class='c'>Pts</th></tr></thead><tbody>" +
      detD.map(function (d, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(d.id) + "</td><td>" + esc(d.clase) + "</td>" +
          "<td class='c'>" + (d.marcadas.join(", ") || "—") + "</td><td class='c'>" + esc(d.correctas.join(", ")) + "</td>" +
          "<td class='c'>" + d.aciertos + "</td>" +
          "<td class='c " + (d.puntos === 2 ? "ok" : (d.puntos === 1 ? "" : "bad")) + "'>" + n2c(d.puntos) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    html += '<div class="acciones"><button class="btn ghost" id="btnCsv">Exportar CSV</button>' +
      '<button class="btn ghost" id="btnImprimir2">Imprimir / PDF</button></div>';
    caja.innerHTML = html;
    var bc = $("#btnCsv"); if (bc) bc.addEventListener("click", exportarCsv);
    var bi = $("#btnImprimir2"); if (bi) bi.addEventListener("click", imprimirCorreccion);
  }

  function enIframe() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  function bajarArchivo(nombre, contenido, tipo) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo || "text/html;charset=utf-8" }));
    a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  /* Imprime la corrección. Si el diálogo está bloqueado (panel de vista previa),
     descarga un HTML imprimible para que el profesor lo abra y guarde como PDF. */
  function imprimirCorreccion() {
    if (!enIframe()) { window.print(); return; }
    var p = estado.payload || armarPayload();
    var cuerpo = ($("#comprobante") ? $("#comprobante").outerHTML : "") +
      ($("#codigoEntrega") ? $("#codigoEntrega").outerHTML : "") +
      ($("#cardCorreccion") && !$("#cardCorreccion").hidden ? $("#cardCorreccion").outerHTML : "");
    var css = "body{font:13px/1.5 Helvetica,Arial,sans-serif;color:#16202b;margin:22px}" +
      "h1{font-size:18px;margin:0 0 4px}h2{font-size:15px;margin:16px 0 6px;color:#12496b}" +
      "h3{font-size:13px;margin:12px 0 4px}table{border-collapse:collapse;width:100%;font-size:12px;margin:6px 0}" +
      "th,td{border:1px solid #d6dee7;padding:4px 6px;text-align:left}th{background:#f1f6fa}" +
      "td.c{text-align:center}.ok{color:#14683c;font-weight:700}.bad{color:#8c1c2b;font-weight:700}" +
      ".nota{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0}" +
      ".nota>div{background:#f6fafd;border:1px solid #d9e8f4;border-radius:8px;padding:8px;text-align:center}" +
      ".nota .big{font-size:20px;font-weight:700;color:#12496b}.nota .lbl{font-size:11px;color:#5b6a79}" +
      ".aviso{border-radius:6px;padding:8px 10px;margin:8px 0;background:#f2f7fb;border:1px solid #d9e8f4}" +
      ".aviso.calmo{background:#eef8f1;border-color:#bfe3cc}.aviso.fuerte{background:#fdecef;border-color:#f3c3cc}" +
      "code{font-family:ui-monospace,Menlo,monospace;word-break:break-all}" +
      "@media print{body{margin:12mm}}";
    var html = "<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'><title>Corrección — " +
      (EXAM.titulo || "") + "</title><style>" + css + "</style></head><body>" +
      "<h1>" + (EXAM.titulo || "") + " — corrección</h1>" + cuerpo + "</body></html>";
    bajarArchivo("correccion-examen2-" + ((p.alumno && p.alumno.legajo) || "s-legajo") + ".html", html, "text/html;charset=utf-8");
    var av = $("#avisoImpresion");
    if (av) { av.hidden = false; av.textContent = "⚠ El panel de vista previa bloquea el diálogo de impresión. " +
      "Descargué la corrección en HTML: abrilo y usá Imprimir → Guardar como PDF. " +
      "También podés abrir el examen en una pestaña del navegador y usar el botón otra vez."; }
    else { window.alert("El panel de vista previa bloquea el diálogo de impresión. Descargué la corrección en HTML: abrilo y usá Imprimir → Guardar como PDF."); }
  }

  function corregirD(p) {
    return EXAM.parteD.preguntas.map(function (q) {
      var marcadas = ((p.parte_d || []).filter(function (x) { return x.id === q.id; })[0] || {}).marcadas || [];
      var entrada = (SECRETO.claveD || {})[q.id] || {};
      var correctas = entrada.verdaderas || [];
      var aciertos = marcadas.filter(function (m) { return correctas.indexOf(m) >= 0; }).length;
      var puntos = aciertos >= 2 ? EXAM.parteD.por_pregunta : (aciertos === 1 ? EXAM.parteD.por_acierto : 0);
      return { id: q.id, clase: q.clase, marcadas: marcadas, correctas: correctas, aciertos: aciertos,
               puntos: puntos, justificacion: entrada.justificacion || "" };
    });
  }
  function puntajeD(p) { return corregirD(p).reduce(function (s, d) { return s + d.puntos; }, 0); }

  function exportarCsv() {
    var p = estado.payload || armarPayload();
    var A = corregirA(p), B = corregirB(p), C = corregirC(p);
    var pa = A.reduce(function (s, d) { return s + d.puntos; }, 0);
    var pb = B.reduce(function (s, d) { return s + d.puntos; }, 0);
    var pc = C.reduce(function (s, d) { return s + d.puntos; }, 0);
    var head = ["Alumno", "Legajo", "Condicion", "Comision", "Intento", "Entregado", "ParteA", "ParteB", "ParteC", "Total", "Estado"];
    var fila = [p.alumno.nombre, p.alumno.legajo, p.alumno.condicion, p.alumno.comision, p.intento, p.entregado,
      pa.toFixed(2), pb.toFixed(2), pc.toFixed(2), (pa + pb + pc).toFixed(2),
      (pa + pb + pc) >= (SECRETO.aprobacion || 60) ? "aprobado" : "no aprobado"];
    A.concat(C).forEach(function (d) { head.push(d.id); fila.push(d.alumno + (d.ok ? "" : "(" + d.correcta + ")")); });
    B.forEach(function (b) { head.push(b.id); fila.push(b.puntos.toFixed(2)); });
    var csv = [head.join(";"), fila.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(";")].join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "correccion-examen2-" + (p.alumno.legajo || "s-legajo") + ".csv";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ---------- bloqueo de pegado ---------- */
  var PEGADO_OK = false;
  var CLAVE_PEGADO_HASH = "22458e85";
  var CAMPOS_LIBRES = ["claveDocente", "clavePegado"];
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
    aviso.innerHTML = "<b>\uD83D\uDEAB No se puede pegar texto.</b><br>En esta instancia las respuestas se escriben a mano.<br>" +
      "<span style='font-size:.9em;opacity:.9'>Solo se saca con la clave del profesor.</span>" +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="clavePegado" type="password" placeholder="Clave del profesor" ' +
      'style="flex:1;min-width:180px;padding:7px 9px;border-radius:6px;border:0;font:inherit;color:#222">' +
      '<button id="btnClavePegado" type="button" style="padding:7px 12px;border:0;border-radius:6px;background:#fff;' +
      'color:#8c1c2b;font-weight:600;cursor:pointer">Habilitar pegado</button>' +
      '</div><div id="msgPegado" style="margin-top:8px;font-size:.9em"></div>';
    document.body.appendChild(aviso);
    try { if (localStorage.getItem("pegadoAviso") === "1") mostrar(); } catch (e) {}

    function mostrar() {
      try { localStorage.setItem("pegadoAviso", "1"); } catch (e) {}
      aviso.style.display = "block";
      var m = document.getElementById("msgPegado"); if (m) m.textContent = "";
      var c = document.getElementById("clavePegado"); if (c) { c.value = ""; c.focus(); }
    }
    document.getElementById("clavePegado").addEventListener("keydown", function (e) {
      if (e.key === "Enter") document.getElementById("btnClavePegado").click();
    });
    document.getElementById("btnClavePegado").addEventListener("click", function () {
      if (hashPegado(document.getElementById("clavePegado").value) === CLAVE_PEGADO_HASH) {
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
      if (CAMPOS_LIBRES.indexOf(t.id || "") >= 0) return;
      if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && (t.type === "text" || t.type === "search"))) {
        ev.preventDefault(); ev.stopPropagation(); mostrar();
      }
    }, true);
    document.addEventListener("drop", function (ev) {
      if (PEGADO_OK) return;
      var t = ev.target || {};
      if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && t.type === "text")) { ev.preventDefault(); mostrar(); }
    }, true);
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


    if (respondidas() > 0 || estado.entregado) {
      $("#avisoReanudar").textContent = "Hay un intento en curso (" + respondidas() + " de " + TOTAL + " respondidas).";
      $("#btnEmpezar").textContent = "Reanudar el examen";
      $("#btnDatos").hidden = false;
    }

    $("#btnEmpezar").addEventListener("click", function () {
      estado.alumno = datosAlumno(); $("#btnDatos").hidden = false;
      persistir(); vista("examen");
    });
    $("#btnDatos").addEventListener("click", function () {
      $("#btnEmpezar").textContent = (respondidas() > 0 || estado.entregado) ? "Reanudar el examen" : "Comenzar el examen";
      vista("portada");
    });
    $("#btnResumen").addEventListener("click", function () {
      vista("resumen");
      pintarResumen();
    });
    $("#btnDesbloquear").addEventListener("click", intentarDesbloqueo);
    $("#claveDocente").addEventListener("keydown", function (e) { if (e.key === "Enter") intentarDesbloqueo(); });
    $("#btnVolverExamen").addEventListener("click", function () { vista("examen"); });
    $("#btnConfirmar").addEventListener("click", confirmar);
    $("#btnDescargarJson").addEventListener("click", function () {
      var p = estado.payload || armarPayload();
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
      a.download = "entrega-examen2-" + (p.alumno.legajo || "s-legajo") + ".json";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    });
    /* Los renders van al final y aislados: si uno falla, los botones ya están enganchados. */
    [["pintarA", pintarA], ["pintarB", pintarB], ["pintarC", pintarC],
     ["pintarPasos", pintarPasos], ["pintarD", pintarD]].forEach(function (par) {
      try { par[1](); } catch (e) { if (window.console) console.error("Error en " + par[0] + ":", e); }
    });
    document.addEventListener("click", cerrarCombos);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarCombos(); });
    try { montarBloqueoPegado(); } catch (e) {}
    try { actualizarAvance(); } catch (e) {}
    if (estado.entregado) {
      try { pintarEntrega(estado.payload); vista("entrega"); } catch (e) { if (window.console) console.error("Error al mostrar la entrega:", e); }
    }

    $("#btnCopiarCodigo").addEventListener("click", function () {
      var p = estado.payload || armarPayload();
      var c = estado.codigo || codigoDe(p);
      if (navigator.clipboard) navigator.clipboard.writeText(c).then(function () { alert("Código copiado."); },
        function () { window.prompt("Copiá el código:", c); });
      else window.prompt("Copiá el código:", c);
    });
    $("#btnImprimir").addEventListener("click", function () { window.print(); });
    $("#btnReiniciar").addEventListener("click", function () {
      if (!window.confirm("¿Borrar el borrador de este navegador y empezar un intento nuevo?")) return;
      localStorage.removeItem(LS);
      location.reload();
    });
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
