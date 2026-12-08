#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Parsea las fuentes docentes (.md) y genera la batería en JSON.

Fuentes (privadas, fuera del repo):
  ~/Downloads/REQUERIMIENTOS_2026_PROFE/FINAL_INGENIERIA_DE_REQUERIMIENTOS_2026_PROFE_V2.md
  ~/Downloads/REQUERIMIENTOS_2026_PROFE/BANCO_FINAL_IR_2026_PROFE.md

Salidas:
  banco/preguntas.json          [PÚBLICO] preguntas sin respuestas
  banco/clave.json              [PRIVADO] respuesta correcta + justificación + baremo + rúbrica
  banco/desarrollos.json        [PÚBLICO] consignas de desarrollo (B01-B05, D01-D06)
  banco/clave-desarrollos.json  [PRIVADO] respuestas modelo de los desarrollos
  examenes/final2026.json       [PÚBLICO] composición del examen final

Uso:  python3 herramientas/parsear_fuentes.py
"""
import json
import os
import re
import sys

HOME = os.path.expanduser("~")
FUENTES = os.path.join(HOME, "Downloads", "REQUERIMIENTOS_2026_PROFE")
FINAL_MD = os.path.join(FUENTES, "FINAL_INGENIERIA_DE_REQUERIMIENTOS_2026_PROFE_V2.md")
BANCO_MD = os.path.join(FUENTES, "BANCO_FINAL_IR_2026_PROFE.md")

LETRAS = ["A", "B", "C", "D"]


def leer(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def lineas(texto):
    return [l.rstrip() for l in texto.splitlines()]


# ---------------------------------------------------------------- FINAL V2
def parsear_final(texto):
    ls = lineas(texto)
    exam = {"consigna": "", "parteBIntro": "", "casos": [], "preguntas": [], "desarrollos": [], "docente": {}}

    # ---- consigna (## Examen) y intro de la Parte B
    modo = None
    casos, preguntas = [], []
    caso_actual, preg_actual = None, None
    desarrollo_actual = None
    docente_lineas = []

    for l in ls:
        s = l.strip()
        if s.startswith("## "):
            if s.startswith("## Examen"):
                modo = "consigna"
            elif s.startswith("## Parte A"):
                modo = "parteA"
            elif s.startswith("## Parte B"):
                modo = "parteB"
            elif s.startswith("## Uso docente"):
                modo = "docente"
            else:
                modo = "otro"
            continue
        if modo == "otro":
            continue

        if modo == "consigna":
            if s and not s.startswith("#"):
                exam["consigna"] += ((" " if exam["consigna"] else "") + s)
            continue

        if modo == "docente":
            docente_lineas.append(l)
            continue

        if modo == "parteA":
            if s.startswith("### Caso "):
                caso_actual = {"id": "C%d" % (len(casos) + 1), "titulo": s[4:].strip(), "texto": ""}
                casos.append(caso_actual)
                preg_actual = None
                continue
            if s.startswith("#### "):
                qid = s[5:].strip().split()[0]
                preg_actual = {"id": qid, "caso": caso_actual["id"] if caso_actual else "",
                               "texto": "", "microcaso": False, "opciones": {}}
                preguntas.append(preg_actual)
                continue
            m = re.match(r"^- ([A-D])\.\s+(.*)$", s)
            if m and preg_actual is not None:
                preg_actual["opciones"][m.group(1)] = m.group(2).strip()
                continue
            if s and not s.startswith("#"):
                if preg_actual is not None:
                    if s.startswith("**Microcaso independiente.**"):
                        preg_actual["microcaso"] = True
                        s = s[len("**Microcaso independiente.**"):].strip()
                    preg_actual["texto"] += ((" " if preg_actual["texto"] else "") + s)
                elif caso_actual is not None:
                    caso_actual["texto"] += ((" " if caso_actual["texto"] else "") + s)
            continue

        if modo == "parteB":
            if s.startswith("### "):
                desarrollo_actual = {"id": s[4:].strip().split()[0], "titulo": s[4:].strip(), "consigna": ""}
                exam["desarrollos"].append(desarrollo_actual)
                continue
            if s and not s.startswith("#") and desarrollo_actual is not None:
                desarrollo_actual["consigna"] += ((" " if desarrollo_actual["consigna"] else "") + s)
            elif s and not s.startswith("#") and desarrollo_actual is None:
                exam["parteBIntro"] += ((" " if exam["parteBIntro"] else "") + s)

    # ---- bloque docente: baremo, tabla de clave, tabla de rúbrica
    doc = "\n".join(docente_lineas)
    baremo = ""
    for l in docente_lineas:
        if l.strip().startswith("Baremo") or l.strip().startswith("Parte A:"):
            baremo += ((" " if baremo else "") + l.strip())
    # tabla de clave:  | A01-B | tema | justificación |
    clave = {}
    for m in re.finditer(r"^\|\s*([A-Z]\d{2})-([A-D])\s*\|\s*([^|]*)\|\s*([^|]*)\|", doc, re.M):
        clave[m.group(1)] = {"letra": m.group(2), "tema": m.group(3).strip(), "justificacion": m.group(4).strip()}
    # rúbrica de la Parte B:  | B01 | c1 | c2 | c3 |
    rubrica = {}
    for m in re.finditer(r"^\|\s*(B\d{2})\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|", doc, re.M):
        rubrica[m.group(1)] = [m.group(2).strip(), m.group(3).strip(), m.group(4).strip()]

    exam["casos"] = casos
    exam["preguntas"] = preguntas
    exam["docente"] = {"baremo": baremo, "clave": clave, "rubricaB": rubrica}
    return exam


# ---------------------------------------------------------------- BANCO
def parsear_banco(texto):
    ls = lineas(texto)
    preguntas, claves, desarrollos, seccion = [], {}, [], ""
    preg_actual = None
    des_actual = None
    matriz = []

    for l in ls:
        s = l.strip()
        if s.startswith("## "):
            seccion = s[3:].strip()
            preg_actual = None
            des_actual = None
            continue
        if s.startswith("### "):
            titulo = s[4:].strip()
            qid = titulo.split()[0]
            if re.match(r"^MC\d{2}$", qid):
                preg_actual = {"id": qid, "caso": seccion, "tema": titulo.split("·", 1)[1].strip() if "·" in titulo else "",
                               "texto": "", "microcaso": False, "opciones": {}}
                preguntas.append(preg_actual)
                des_actual = None
            elif re.match(r"^D\d{2}$", qid):
                des_actual = {"id": qid, "titulo": titulo, "consigna": "", "modelo": ""}
                desarrollos.append(des_actual)
                preg_actual = None
            else:
                preg_actual = None
                des_actual = None
            continue
        if not s:
            continue
        if s.startswith("**Clave.**"):
            cuerpo = s[len("**Clave.**"):]
            for m in re.finditer(r"(MC\d{2})\s+([A-D])\s*:\s*(.*?)(?=(?:MC\d{2}\s+[A-D]\s*:)|$)", cuerpo):
                claves[m.group(1)] = {"letra": m.group(2), "justificacion": m.group(3).strip()}
            continue
        m = re.match(r"^- ([A-D])\.\s+(.*)$", s)
        if m and preg_actual is not None:
            preg_actual["opciones"][m.group(1)] = m.group(2).strip()
            continue
        if s.startswith("|") and "Bloque" not in s and not set(s) <= set("|-: "):
            matriz.append(s)
            continue
        if preg_actual is not None:
            preg_actual["texto"] += ((" " if preg_actual["texto"] else "") + s)
        elif des_actual is not None:
            if s.startswith("**Modelo.**"):
                des_actual["modelo"] = s[len("**Modelo.**"):].strip()
            elif des_actual["modelo"]:
                des_actual["modelo"] += " " + s
            else:
                des_actual["consigna"] += ((" " if des_actual["consigna"] else "") + s)

    return {"preguntas": preguntas, "claves": claves, "desarrollos": desarrollos, "matriz": matriz}


def main():
    for ruta in (FINAL_MD, BANCO_MD):
        if not os.path.exists(ruta):
            print("✗ No encuentro la fuente: %s" % ruta)
            return 1

    final = parsear_final(leer(FINAL_MD))
    banco = parsear_banco(leer(BANCO_MD))

    # ---------- validaciones ----------
    errores = []
    if len(final["preguntas"]) != 20:
        errores.append("final: %d preguntas (esperaba 20)" % len(final["preguntas"]))
    if len(final["desarrollos"]) != 5:
        errores.append("final: %d desarrollos (esperaba 5)" % len(final["desarrollos"]))
    if len(banco["preguntas"]) != 24:
        errores.append("banco: %d preguntas (esperaba 24)" % len(banco["preguntas"]))
    if len(banco["desarrollos"]) != 6:
        errores.append("banco: %d desarrollos (esperaba 6)" % len(banco["desarrollos"]))
    for p in final["preguntas"] + banco["preguntas"]:
        faltan = [L for L in LETRAS if L not in p["opciones"]]
        if faltan:
            errores.append("%s: faltan opciones %s" % (p["id"], faltan))
        if not p["texto"].strip():
            errores.append("%s: sin enunciado" % p["id"])
    for p in final["preguntas"]:
        if p["id"] not in final["docente"]["clave"]:
            errores.append("final: sin clave %s" % p["id"])
    for p in banco["preguntas"]:
        if p["id"] not in banco["claves"]:
            errores.append("banco: sin clave %s" % p["id"])
    if errores:
        print("✗ Parseo abortado:")
        for e in errores:
            print("   -", e)
        return 1

    # ---------- banco/preguntas.json (público, sin respuestas) ----------
    preguntas = []
    for p in final["preguntas"]:
        preguntas.append({
            "id": p["id"], "origen": "final2026", "caso": p["caso"], "microcaso": p["microcaso"],
            "tema": final["docente"]["clave"][p["id"]]["tema"], "texto": p["texto"], "opciones": p["opciones"],
        })
    for p in banco["preguntas"]:
        preguntas.append({
            "id": p["id"], "origen": "banco", "caso": p["caso"], "microcaso": False,
            "tema": p["tema"], "texto": p["texto"], "opciones": p["opciones"],
        })

    # ---------- banco/clave.json (PRIVADO) ----------
    clave = {"final2026": {}, "banco": {}}
    for p in final["preguntas"]:
        d = final["docente"]["clave"][p["id"]]
        clave["final2026"][p["id"]] = {"letra": d["letra"], "tema": d["tema"], "justificacion": d["justificacion"]}
    for p in banco["preguntas"]:
        d = banco["claves"][p["id"]]
        clave["banco"][p["id"]] = {"letra": d["letra"], "tema": p["tema"], "justificacion": d["justificacion"]}

    # ---------- desarrollos ----------
    desarrollos_publicos = []
    for d in final["desarrollos"]:
        desarrollos_publicos.append({"id": d["id"], "origen": "final2026", "titulo": d["titulo"], "consigna": d["consigna"]})
    for d in banco["desarrollos"]:
        desarrollos_publicos.append({"id": d["id"], "origen": "banco", "titulo": d["titulo"], "consigna": d["consigna"]})

    clave_desarrollos = {
        "baremo": final["docente"]["baremo"],
        "rubricaB": final["docente"]["rubricaB"],
        "modelos": {d["id"]: d["modelo"] for d in banco["desarrollos"]},
    }

    # ---------- examenes/final2026.json (público) ----------
    examen = {
        "id": "final2026",
        "titulo": "Final de Ingeniería de Requerimientos 2026",
        "meta": {
            "institucion": "FACULTAD Tecnología Informática",
            "carrera": "Ingeniería en Sistemas Informáticos",
            "asignatura": "Ingeniería de Requerimientos",
            "examen": "Examen Final · Mesa 1",
            "profesor": "Alejandro Sartorio",
            "sede": "Rosario",
        },
        "config": {
            "fecha": "____ / ____ / 2026",
            "duracion_min": 120,
            "puntaje_aprobacion": 6.0,
            "politica_ia": "Uso de IA permitido solo como apoyo de redacción; las respuestas deben citar evidencia del TP del equipo. Declarar su uso al final de cada consigna.",
        },
        "consigna": final["consigna"],
        "parteBIntro": final["parteBIntro"],
        "casos": final["casos"],
        "preguntas": [p["id"] for p in final["preguntas"]],
        "desarrollos": [d["id"] for d in final["desarrollos"]],
        "puntaje": {"parteA_total": 4, "parteA_por_acierto": 0.2, "parteB_total": 6, "parteB_por_consigna": 1.2},
    }

    os.makedirs("banco", exist_ok=True)
    os.makedirs("examenes", exist_ok=True)
    esc = lambda o, p: open(p, "w", encoding="utf-8").write(json.dumps(o, ensure_ascii=False, indent=2) + "\n")
    esc(preguntas, "banco/preguntas.json")
    esc(clave, "banco/clave.json")
    esc(desarrollos_publicos, "banco/desarrollos.json")
    esc(clave_desarrollos, "banco/clave-desarrollos.json")
    esc(examen, "examenes/final2026.json")

    print("✓ banco/preguntas.json          %d preguntas (20 final + 24 banco)" % len(preguntas))
    print("✓ banco/clave.json              %d final + %d banco (PRIVADO)" % (len(clave["final2026"]), len(clave["banco"])))
    print("✓ banco/desarrollos.json        %d desarrollos" % len(desarrollos_publicos))
    print("✓ banco/clave-desarrollos.json  %d modelos + baremo + rúbrica (PRIVADO)" % len(clave_desarrollos["modelos"]))
    print("✓ examenes/final2026.json       %d casos, %d preguntas, %d desarrollos" %
          (len(examen["casos"]), len(examen["preguntas"]), len(examen["desarrollos"])))
    print("  clave final:", "".join(clave["final2026"][p]["letra"] for p in examen["preguntas"]))
    print("  baremo:", clave_desarrollos["baremo"][:90], "...")
    return 0


if __name__ == "__main__":
    sys.exit(main())
