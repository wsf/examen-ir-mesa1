#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera el SOLUCIONARIO del final de Ingeniería de Requerimientos 2026 (material docente, privado).

Lee el banco del proyecto y escribe `docente/solucionario.html` (se imprime a PDF desde el navegador):

  banco/preguntas.json          enunciados y opciones (público)
  banco/clave.json              letra correcta + tema + justificación (privado)
  banco/desarrollos.json        consignas de la Parte B
  banco/clave-desarrollos.json  baremo + rúbrica (privado)
  examenes/final2026.json       qué ítems entran, los casos y la configuración

Uso:  python3 herramientas/gen_solucionario.py
"""

from __future__ import annotations

import html
import json
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
BANCO = RAIZ / "banco"
EXAMEN = json.loads((RAIZ / "examenes/final2026.json").read_text(encoding="utf-8"))
CFG = EXAMEN["config"]
PUNTAJE = EXAMEN["puntaje"]

preguntas = {p["id"]: p for p in json.loads((BANCO / "preguntas.json").read_text(encoding="utf-8"))}
desarrollos = {d["id"]: d for d in json.loads((BANCO / "desarrollos.json").read_text(encoding="utf-8"))}
clave = json.loads((BANCO / "clave.json").read_text(encoding="utf-8"))["final2026"]
clave_dev = json.loads((BANCO / "clave-desarrollos.json").read_text(encoding="utf-8"))
rubrica = clave_dev["rubricaB"]
casos = {c["id"]: c for c in EXAMEN["casos"]}


def esc(s) -> str:
    return html.escape(str(s if s is not None else ""))


def ref(p: dict) -> str:
    return " · ".join(r.get("texto", "") for r in (p.get("referencia") or []))


def parte_a() -> str:
    bloques = []
    for pid in EXAMEN["preguntas"]:
        p = preguntas.get(pid)
        if not p:
            continue
        c = clave.get(pid, {})
        correcta = c.get("letra", "")
        caso = p.get("caso") or ""
        etiqueta_caso = casos.get(caso, {}).get("titulo", "") if caso and not p.get("microcaso") else "microcaso"
        opciones = "".join(
            f'<li class="{"ok" if letra == correcta else ""}">'
            f'<span class="letra">{letra}</span> {esc(texto)}'
            f'{" <span class=&quot;tilde&quot;>✓ correcta</span>" if letra == correcta else ""}</li>'
            for letra, texto in (p.get("opciones") or {}).items())
        bloques.append(f"""
        <div class="item">
          <p class="cab"><span class="id">{esc(pid)}</span>
             <span class="caso">{esc(etiqueta_caso)}</span>
             <span class="pts">{PUNTAJE['parteA_por_acierto']} pts</span></p>
          <p class="tema">Tema: {esc(p.get('tema'))} · Clase(s): {esc(p.get('clases'))}</p>
          <p class="enunciado">{esc(p.get('texto'))}</p>
          <ol class="opciones">{opciones}</ol>
          <p class="resp">Respuesta correcta: <span class="clave">{esc(correcta)}</span></p>
          <p class="just"><strong>Por qué:</strong> {esc(c.get('justificacion'))}</p>
          <p class="fuente">Fuente: {esc(ref(p))}</p>
        </div>""")
    return "".join(bloques)


def parte_b() -> str:
    bloques = []
    for did in EXAMEN["desarrollos"]:
        d = desarrollos.get(did)
        if not d:
            continue
        criterios = rubrica.get(did, [])
        lista = "".join(
            f'<li><strong>{0.40:.2f}</strong> si está completo · <strong>0,20</strong> si es parcial · '
            f'<strong>0</strong> si falta o es incorrecto — {esc(c)}</li>' for c in criterios)
        bloques.append(f"""
        <div class="item">
          <p class="cab"><span class="id">{esc(did)}</span>
             <span class="caso">{esc(d.get('titulo'))}</span>
             <span class="pts">{PUNTAJE['parteB_por_consigna']} pts</span></p>
          <p class="tema">Tema: {esc(d.get('tema'))} · Clase(s): {esc(d.get('clases'))}</p>
          <p class="enunciado">{esc(d.get('consigna'))}</p>
          <p class="rotulo">Qué se evalúa (3 criterios · 0,40 cada uno)</p>
          <ul class="criterios">{lista}</ul>
          <p class="fuente">Fuente: {esc(ref(d))}</p>
        </div>""")
    return "".join(bloques)


def anexo_casos() -> str:
    return "".join(
        f'<div class="caso-bloque"><p class="caso-titulo">{esc(c["titulo"])}</p>'
        f'<p>{esc(c["texto"])}</p></div>' for c in EXAMEN["casos"])


html_doc = f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<title>Solucionario · {esc(EXAMEN['titulo'])}</title>
<link rel="stylesheet" href="../final-2026/styles.css">
<style>
  @page {{ size: A4; margin: 14mm 13mm; }}
  body {{ background:#fff; font-size:10.5pt; line-height:1.42; margin:0; }}
  .hoja {{ max-width:none; margin:0; padding:0; border:0; box-shadow:none; }}
  header.doc {{ text-align:center; border-bottom:2px solid #17130f; padding-bottom:.4rem; margin-bottom:.9rem; }}
  header.doc .uni {{ margin:0; font-variant:small-caps; letter-spacing:.06em; font-size:.88rem; }}
  header.doc h1 {{ font-size:1.25rem; margin:.25rem 0; }}
  header.doc p {{ margin:.1rem 0; font-size:.88rem; }}
  header.doc .aviso {{ border:1px solid #7a1f2b; background:#f8eeee; color:#7a1f2b; padding:.25rem .5rem;
    display:inline-block; margin-top:.35rem; font-size:.82rem; }}
  h2.parte {{ font-variant:small-caps; letter-spacing:.05em; text-align:center; font-size:1rem;
    border-top:1px solid #17130f; border-bottom:1px solid #17130f; padding:.2rem 0; margin:1rem 0 .6rem; }}
  h2.parte {{ break-before:page; }}
  .item {{ break-inside:avoid; margin:0 0 .7rem; padding-left:.5rem; border-left:3px solid #e3ded4; }}
  .cab {{ margin:0 0 .1rem; font-size:.85rem; color:#5c554d; }}
  .id {{ font-family:var(--mono,monospace); font-weight:700; color:#7a1f2b; }}
  .caso {{ font-variant:small-caps; letter-spacing:.04em; }}
  .pts {{ float:right; font-variant:small-caps; }}
  .tema {{ margin:0 0 .15rem; font-size:.82rem; font-style:italic; color:#5c554d; }}
  .enunciado {{ margin:.15rem 0 .25rem; font-weight:600; }}
  ol.opciones {{ list-style:none; margin:.2rem 0 .25rem; padding:0; font-size:.95rem; }}
  ol.opciones li {{ margin:.1rem 0; padding:.15rem .4rem; border-radius:3px; }}
  ol.opciones li.ok {{ background:#eaf5ec; border-left:3px solid #1c6b3a; }}
  .letra {{ font-family:var(--mono,monospace); font-weight:700; color:#7a1f2b; margin-right:.2rem; }}
  .tilde {{ color:#1c6b3a; font-weight:700; font-size:.82rem; white-space:nowrap; }}
  .resp {{ margin:.15rem 0; }}
  .clave {{ font-family:var(--mono,monospace); font-weight:700; color:#1c6b3a; font-size:1.05rem; }}
  .just {{ margin:.1rem 0; border-left:3px solid #1c6b3a; background:#f3f8f4; padding:.2rem .45rem; }}
  .fuente {{ margin:.15rem 0 0; font-size:.8rem; color:#8a8279; }}
  .rotulo {{ margin:.25rem 0 .05rem; font-size:.78rem; font-variant:small-caps; letter-spacing:.05em; color:#6b645c; }}
  ul.criterios {{ margin:.1rem 0 .2rem 1.05rem; padding:0; font-size:.93rem; }}
  ul.criterios li {{ margin:.1rem 0; }}
  .caso-bloque {{ break-inside:avoid; margin:0 0 .6rem; border:1px solid #ddd6c9; background:#fbfaf6; padding:.4rem .6rem; }}
  .caso-titulo {{ margin:0 0 .15rem; font-weight:700; font-variant:small-caps; }}
  .baremo {{ border:1px solid #ddd6c9; background:#fbfaf6; padding:.5rem .7rem; margin:.6rem 0; }}
  .pie-doc {{ margin-top:.9rem; border-top:1px solid #c8c1b6; padding-top:.25rem; font-size:.72rem; color:#8a8279; text-align:center; }}
</style></head>
<body><main class="hoja">
  <header class="doc">
    <p class="uni">{esc(EXAMEN['meta']['institucion'])} · {esc(EXAMEN['meta']['asignatura'])}</p>
    <h1>{esc(EXAMEN['titulo'])} — solucionario</h1>
    <p>{esc(EXAMEN['meta']['examen'])} · Prof. {esc(EXAMEN['meta']['profesor'])} · {esc(EXAMEN['meta']['sede'])}</p>
    <p>Parte A: {len(EXAMEN['preguntas'])} de opción múltiple ({PUNTAJE['parteA_total']} puntos) ·
       Parte B: {len(EXAMEN['desarrollos'])} consignas ({PUNTAJE['parteB_total']} puntos) ·
       aprueba con {CFG['puntaje_aprobacion']} · <strong>sin límite de tiempo</strong></p>
    <p class="aviso">Material docente — no se entrega a los alumnos.</p>
  </header>

  <div class="baremo">
    <strong>Baremo.</strong> Parte A: {PUNTAJE['parteA_total']} puntos, {PUNTAJE['parteA_por_acierto']} por acierto.
    Parte B: {PUNTAJE['parteB_total']} puntos, {PUNTAJE['parteB_por_consigna']} por consigna; cada consigna tiene
    3 criterios de 0,40 (0,40 completo · 0,20 parcial · 0 incompleto). Aprobación: {CFG['puntaje_aprobacion']} puntos.
    El orden de las opciones se baraja por intento: corregir por <strong>ID original</strong>, no por la letra en pantalla.
  </div>

  <h2 class="parte">Parte A · opción múltiple — respuestas y justificación</h2>
  {parte_a()}

  <h2 class="parte">Parte B · consignas de desarrollo — qué se evalúa</h2>
  <p class="fuente">Las consignas se responden con el TP de cada equipo: por eso no hay una respuesta modelo
  única, sino los criterios que debe cumplir una respuesta completa.</p>
  {parte_b()}

  <h2 class="parte">Anexo · los cinco casos</h2>
  {anexo_casos()}

  <p class="pie-doc">{esc(EXAMEN['titulo'])} · solucionario docente · {esc(EXAMEN['meta']['asignatura'])}</p>
</main></body></html>"""

destino = RAIZ / "docente" / "solucionario.html"
destino.parent.mkdir(parents=True, exist_ok=True)
destino.write_text(html_doc, encoding="utf-8")
print(f"  ✓ {destino}  ({len(html_doc)/1024:.1f} KB)")
print(f"    {len(EXAMEN['preguntas'])} preguntas + {len(EXAMEN['desarrollos'])} consignas + {len(casos)} casos")
