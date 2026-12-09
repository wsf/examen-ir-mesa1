#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Parsea las fuentes docentes (.md) y genera la batería en JSON.

Fuente principal (privada, fuera del repo):
  ~/Downloads/REQUERIMIENTOS_2026_PROFE/COMPILADO_FINAL_IR_2026_CON_REFERENCIAS_PROFE 2.md
  (contiene el final y el banco; se corta en «## Fin del contenido del final»)

Fuentes alternativas (formato anterior, un archivo por parte):
  FINAL_INGENIERIA_DE_REQUERIMIENTOS_2026_PROFE_V2.md  +  BANCO_FINAL_IR_2026_PROFE.md

Extrae, por cada ítem: tema evaluado, clase(s) y referencia(s) de estudio.
Salidas:
  banco/preguntas.json          [PÚBLICO] preguntas sin respuestas, con tema/clases/referencia
  banco/desarrollos.json        [PÚBLICO] consignas de desarrollo, con tema/clases/referencia
  banco/clave.json              [PRIVADO] respuesta correcta + justificación + baremo + rúbrica
  banco/clave-desarrollos.json  [PRIVADO] respuestas modelo de los desarrollos
  examenes/final2026.json       [PÚBLICO] composición del examen (la config ya editada se conserva)

Uso:  python3 herramientas/parsear_fuentes.py [ruta.md ...]
"""
import json
import os
import re
import sys

HOME = os.path.expanduser("~")
FUENTES = os.path.join(HOME, "Downloads", "REQUERIMIENTOS_2026_PROFE")
LEGACY_FINAL = os.path.join(FUENTES, "FINAL_INGENIERIA_DE_REQUERIMIENTOS_2026_PROFE_V2.md")
LEGACY_BANCO = os.path.join(FUENTES, "BANCO_FINAL_IR_2026_PROFE.md")


def buscar_compilado():
    """El compilado con referencias puede estar en Downloads o en la subcarpeta de la cátedra."""
    import glob
    patrones = [
        os.path.join(FUENTES, "*CON_REFERENCIAS*.md"),
        os.path.join(HOME, "Downloads", "*COMPILADO*CON_REFERENCIAS*.md"),
        os.path.join(HOME, "Downloads", "*CON_REFERENCIAS*.md"),
    ]
    for patron in patrones:
        hits = sorted(glob.glob(patron))
        if hits:
            return hits[-1]
    return None


LETRAS = ["A", "B", "C", "D"]
RE_OPCION = re.compile(r"^- ([A-D])\.\s+(.*)$")
RE_LINK = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
RE_CAMPO = re.compile(r"^\*\*(Tema evaluado|Clase\(s\)|Referencia de estudio):\*\*\s*(.*)$")


def leer(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def partir_fuentes(textos):
    """Separa el contenido estudiantil del banco, venga de un compilado o de dos archivos."""
    final, banco = [], []
    for texto in textos:
        if "## Fin del contenido del final" in texto:
            a, b = texto.split("## Fin del contenido del final", 1)
            # el bloque «Uso docente» va después del marcador pero pertenece al final
            m_uso = re.search(r"^## Uso docente", b, re.M)
            if m_uso:
                resto = b[m_uso.start():]
                m_fin = re.search(r"^# ", resto, re.M)
                corte = m_uso.start() + (m_fin.start() if m_fin else len(resto))
                a += "\n" + b[m_uso.start():corte]
                b = b[:m_uso.start()] + b[corte:]
            final.append(a)
            banco.append(b)
        elif re.search(r"^#### A\d{2}", texto, re.M):
            final.append(texto)
        elif re.search(r"^### MC\d{2}", texto, re.M):
            banco.append(texto)
        else:
            print("! No pude clasificar una fuente (¿le falta el marcador de fin?)")
    return "\n".join(final), "\n".join(banco)


def refs_de(linea):
    """Devuelve [{texto, url}, ...] de una línea de referencia."""
    return [{"texto": m.group(1).strip(), "url": m.group(2).strip()} for m in RE_LINK.finditer(linea)]


def item_vacio(idc):
    return {"id": idc, "caso": "", "tema": "", "clases": "", "referencia": [], "referencia_texto": "",
            "texto": "", "microcaso": False, "opciones": {}}


def aplicar_campo(item, campo, valor):
    """Carga tema / clases / referencia en un ítem (pregunta o desarrollo)."""
    if campo == "Tema evaluado":
        item["tema"] = valor.strip()
    elif campo == "Clase(s)":
        item["clases"] = valor.strip()
    elif campo == "Referencia de estudio":
        item["referencia_texto"] = valor.strip()
        item["referencia"] = refs_de(valor)


# ---------------------------------------------------------------- FINAL
def parsear_final(texto):
    ls = [l.rstrip() for l in texto.splitlines()]
    exam = {"consigna": "", "parteBIntro": "", "casos": [], "preguntas": [], "desarrollos": [], "docente": {}}
    modo = None
    casos = []
    caso_actual = preg_actual = des_actual = None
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
                modo = "otro"          # Instrucciones, «Cómo instrumentar las referencias», etc.
            continue
        if modo in (None, "otro"):
            continue
        if modo == "consigna":
            if s and not s.startswith("#"):
                exam["consigna"] += ((" " if exam["consigna"] else "") + s)
            continue
        if modo == "docente":
            docente_lineas.append(l)
            continue

        m = RE_CAMPO.match(s)
        if m:
            objetivo = des_actual if modo == "parteB" else preg_actual
            if objetivo is not None:
                aplicar_campo(objetivo, m.group(1), m.group(2))
            continue

        if modo == "parteA":
            if s.startswith("### Caso "):
                caso_actual = {"id": "C%d" % (len(casos) + 1), "titulo": s[4:].strip(), "texto": ""}
                casos.append(caso_actual)
                preg_actual = None
                continue
            if s.startswith("#### "):
                preg_actual = item_vacio(s[5:].strip().split()[0])
                preg_actual["caso"] = caso_actual["id"] if caso_actual else ""
                exam["preguntas"].append(preg_actual)
                continue
            m = RE_OPCION.match(s)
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
                des_actual = item_vacio(s[4:].strip().split()[0])
                des_actual["titulo"] = s[4:].strip()
                des_actual["consigna"] = ""
                exam["desarrollos"].append(des_actual)
                continue
            if s and not s.startswith("#"):
                if des_actual is not None:
                    des_actual["consigna"] += ((" " if des_actual["consigna"] else "") + s)
                else:
                    exam["parteBIntro"] += ((" " if exam["parteBIntro"] else "") + s)

    doc = "\n".join(docente_lineas)
    baremo = ""
    for l in docente_lineas:
        if l.strip().startswith("Baremo") or l.strip().startswith("Parte A:"):
            baremo += ((" " if baremo else "") + l.strip())
    clave = {}
    for m in re.finditer(r"^\|\s*([A-Z]\d{2})-([A-D])\s*\|\s*([^|]*)\|\s*([^|]*)\|", doc, re.M):
        clave[m.group(1)] = {"letra": m.group(2), "tema": m.group(3).strip(), "justificacion": m.group(4).strip()}
    rubrica = {}
    for m in re.finditer(r"^\|\s*(B\d{2})\s*\|\s*([^|]*)\|\s*([^|]*)\|\s*([^|]*)\|", doc, re.M):
        rubrica[m.group(1)] = [m.group(2).strip(), m.group(3).strip(), m.group(4).strip()]

    exam["casos"] = casos
    exam["docente"] = {"baremo": baremo, "clave": clave, "rubricaB": rubrica}
    return exam


# ---------------------------------------------------------------- BANCO
def parsear_banco(texto):
    ls = [l.rstrip() for l in texto.splitlines()]
    preguntas, claves, desarrollos, seccion = [], {}, [], ""
    preg_actual = des_actual = None
    matriz = []

    for l in ls:
        s = l.strip()
        if s.startswith("## "):
            seccion = s[3:].strip()
            preg_actual = des_actual = None
            continue
        if s.startswith("### "):
            titulo = s[4:].strip()
            qid = titulo.split()[0]
            if re.match(r"^MC\d{2}$", qid):
                preg_actual = item_vacio(qid)
                preg_actual["caso"] = seccion
                preg_actual["subtitulo"] = titulo.split("·", 1)[1].strip() if "·" in titulo else ""
                preguntas.append(preg_actual)
                des_actual = None
            elif re.match(r"^D\d{2}$", qid):
                des_actual = item_vacio(qid)
                des_actual["titulo"] = titulo
                des_actual["consigna"] = ""
                des_actual["modelo"] = ""
                desarrollos.append(des_actual)
                preg_actual = None
            else:
                preg_actual = des_actual = None
            continue
        if not s:
            continue
        if s.startswith("**Clave.**"):
            for m in re.finditer(r"(MC\d{2})\s+([A-D])\s*:\s*(.*?)(?=(?:MC\d{2}\s+[A-D]\s*:)|$)", s[len("**Clave.**"):]):
                claves[m.group(1)] = {"letra": m.group(2), "justificacion": m.group(3).strip()}
            continue
        m = RE_CAMPO.match(s)
        if m:
            objetivo = preg_actual or des_actual
            if objetivo is not None:
                aplicar_campo(objetivo, m.group(1), m.group(2))
            continue
        m = RE_OPCION.match(s)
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
    rutas = sys.argv[1:]
    if not rutas:
        compilado = buscar_compilado()
        rutas = [compilado] if compilado else [LEGACY_FINAL, LEGACY_BANCO]
    faltan = [r for r in rutas if not os.path.exists(r)]
    if faltan:
        print("✗ No encuentro la fuente: %s" % faltan[0])
        return 1

    texto_final, texto_banco = partir_fuentes([leer(r) for r in rutas])
    if not texto_final or not texto_banco:
        print("✗ No pude separar el final del banco. Revisá el marcador «## Fin del contenido del final».")
        return 1

    final = parsear_final(texto_final)
    banco = parsear_banco(texto_banco)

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
        faltan_op = [L for L in LETRAS if L not in p["opciones"]]
        if faltan_op:
            errores.append("%s: faltan opciones %s" % (p["id"], faltan_op))
        if not p["texto"].strip():
            errores.append("%s: sin enunciado" % p["id"])
        if not p["tema"]:
            errores.append("%s: sin «Tema evaluado»" % p["id"])
        if not p["clases"]:
            errores.append("%s: sin «Clase(s)»" % p["id"])
        if not p["referencia"]:
            errores.append("%s: sin «Referencia de estudio»" % p["id"])
    for d in final["desarrollos"] + banco["desarrollos"]:
        if not d["referencia"]:
            errores.append("%s: sin «Referencia de estudio»" % d["id"])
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
            "tema": p["tema"], "clases": p["clases"], "referencia": p["referencia"],
            "texto": p["texto"], "opciones": p["opciones"],
        })
    for p in banco["preguntas"]:
        preguntas.append({
            "id": p["id"], "origen": "banco", "caso": p["caso"], "microcaso": False,
            "tema": p["tema"], "clases": p["clases"], "referencia": p["referencia"],
            "subtitulo": p.get("subtitulo", ""), "texto": p["texto"], "opciones": p["opciones"],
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
        desarrollos_publicos.append({"id": d["id"], "origen": "final2026", "titulo": d["titulo"],
                                     "tema": d["tema"], "clases": d["clases"], "referencia": d["referencia"],
                                     "consigna": d["consigna"]})
    for d in banco["desarrollos"]:
        desarrollos_publicos.append({"id": d["id"], "origen": "banco", "titulo": d["titulo"],
                                     "tema": d["tema"], "clases": d["clases"], "referencia": d["referencia"],
                                     "consigna": d["consigna"]})
    clave_desarrollos = {
        "baremo": final["docente"]["baremo"],
        "rubricaB": final["docente"]["rubricaB"],
        "modelos": {d["id"]: d["modelo"] for d in banco["desarrollos"]},
    }

    # ---------- examenes/final2026.json (público; la config editada se conserva) ----------
    ruta_examen = os.path.join("examenes", "final2026.json")
    config = {
        "fecha": "____ / ____ / 2026",
        "duracion_min": 120,
        "puntaje_aprobacion": 6.0,
        "modo": "cerrada",
        "referencias": {"mostrar": True, "enlazar_al_entregar": True},
        "politica_ia": "Uso de IA permitido solo como apoyo de redacción; las respuestas deben citar "
                       "evidencia del TP del equipo. Declarar su uso al final de cada consigna.",
    }
    if os.path.exists(ruta_examen):
        try:
            with open(ruta_examen, encoding="utf-8") as fh:
                anterior = json.load(fh)
            for k, v in (anterior.get("config") or {}).items():
                config[k] = v          # lo que la cátedra haya configurado manda
        except Exception:
            pass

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
            "sitio": "https://teo-req-uai.netlify.app/",
        },
        "config": config,
        "consigna": final["consigna"],
        "parteBIntro": final["parteBIntro"],
        "casos": final["casos"],
        "preguntas": [p["id"] for p in final["preguntas"]],
        "desarrollos": [d["id"] for d in final["desarrollos"]],
        "puntaje": {"parteA_total": 4, "parteA_por_acierto": 0.2, "parteB_total": 6, "parteB_por_consigna": 1.2},
    }

    os.makedirs("banco", exist_ok=True)
    os.makedirs("examenes", exist_ok=True)

    def esc(o, p):
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(o, ensure_ascii=False, indent=2) + "\n")

    esc(preguntas, "banco/preguntas.json")
    esc(clave, "banco/clave.json")
    esc(desarrollos_publicos, "banco/desarrollos.json")
    esc(clave_desarrollos, "banco/clave-desarrollos.json")
    esc(examen, ruta_examen)

    con_ref = len([p for p in preguntas if p["referencia"]])
    print("✓ banco/preguntas.json          %d preguntas (20 final + 24 banco), %d con referencia" % (len(preguntas), con_ref))
    print("✓ banco/clave.json              %d final + %d banco (PRIVADO)" % (len(clave["final2026"]), len(clave["banco"])))
    print("✓ banco/desarrollos.json        %d desarrollos" % len(desarrollos_publicos))
    print("✓ banco/clave-desarrollos.json  %d modelos + baremo + rúbrica (PRIVADO)" % len(clave_desarrollos["modelos"]))
    print("✓ examenes/final2026.json       %d casos, %d preguntas, %d desarrollos · modo=%s" %
          (len(examen["casos"]), len(examen["preguntas"]), len(examen["desarrollos"]), config.get("modo")))
    print("  clave final:", "".join(clave["final2026"][p]["letra"] for p in examen["preguntas"]))
    print("  ejemplo:", preguntas[0]["id"], "|", preguntas[0]["tema"], "| clases", preguntas[0]["clases"],
          "|", [r["texto"] for r in preguntas[0]["referencia"]])
    return 0


if __name__ == "__main__":
    sys.exit(main())
