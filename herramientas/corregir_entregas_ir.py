#!/usr/bin/env python3
"""Corrige las entregas en JSON del Final integrador de Ingeniería de Requerimientos (examen2).

Uso:
    python3 herramientas/corregir_entregas_ir.py <archivo.json | carpeta>
    python3 herramientas/corregir_entregas_ir.py <carpeta> --registro docente/correcciones-examen2.md

Lee las entregas que la app exporta (o que los alumnos mandan por correo), las corrige contra la
clave en claro de docente/clave-examen2.json y devuelve, por alumno: la nota por parte, la nota
final, el veredicto, los errores con su fundamento y el detalle de cada ítem.

Partes del examen (110 puntos, aprueba con el 60 % = 66):
    A  13 de opción múltiple                    3 puntos cada una      39
    B   5 de completar y asociar                1,5 término + 1 ejemplo por mitad   25
    C   6 etapas del TP Integrador              6 puntos cada una      36
    D   5 de dos verdaderas y dos falsas        2 puntos las dos, 1 una   10
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
import unicodedata

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CLAVE = RAIZ / "docente" / "clave-examen2.json"
DATOS = RAIZ / "examen2" / "datos.js"

PUNTOS_A = 3.0
PUNTOS_C = 6.0
PUNTOS_B_TERMINO = 1.5
PUNTOS_B_EJEMPLO = 1.0
PUNTOS_D_PARCIAL = 1.0
PUNTOS_D_TOTAL = 2.0

# --------------------------------------------------------------------------- utilidades


def norm(s) -> str:
    """Minúsculas, sin acentos ni puntuación: para comparar términos escritos a mano."""
    if s is None:
        return ""
    t = unicodedata.normalize("NFD", str(s))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = t.lower().strip()
    for ch in ".,;:!¡?¿\"'()[]{}":
        t = t.replace(ch, " ")
    return " ".join(t.split())


def n2c(x) -> str:
    return f"{round(float(x) + 1e-9, 2):.2f}".replace(".", ",")


def leer_datos_examen():
    """Los textos del examen (enunciados, clases) para el informe de errores."""
    if not DATOS.exists():
        return {}
    import subprocess

    js = (
        "const fs=require('fs');global.window={};"
        f"eval(fs.readFileSync({json.dumps(str(DATOS))},'utf8'));"
        "const E=window.EXAM;"
        "console.log(JSON.stringify({titulo:E.titulo,"
        "A:E.parteA.map(q=>({id:q.id,clase:q.clase,texto:q.texto,opciones:q.opciones})),"
        "B:E.parteB.map(b=>({id:b.id,clase:b.clase,banco:b.banco,"
        "espacios:b.espacios.map(e=>({id:e.id,texto:e.texto})),"
        "ejemplos:b.ejemplos.map(e=>({id:e.id,texto:e.texto}))})),"
        "C:E.parteC.etapas.map(e=>({id:e.id,clase:e.clase,titulo:e.titulo})),"
        "D:E.parteD.preguntas.map(q=>({id:q.id,clase:q.clase,enunciado:q.enunciado,opciones:q.opciones}))}));"
    )
    try:
        out = subprocess.run(["node", "-e", js], capture_output=True, text=True, timeout=30)
        return json.loads(out.stdout)
    except Exception:
        return {}


# --------------------------------------------------------------------------- corrección


def corregir(entrega: dict, clave: dict, datos: dict) -> dict:
    resp = entrega.get("respuestas") or {}
    completar = entrega.get("completar") or {}
    asociar = entrega.get("asociar") or {}
    parte_d = {x.get("id"): x for x in (entrega.get("parte_d") or []) if isinstance(x, dict)}

    detalle = []
    errores = []

    # ---- Parte A y C: opción múltiple contra la clave
    for idq, c in clave["clave"].items():
        letra = c["letra"] if isinstance(c, dict) else c
        just = c.get("justificacion", "") if isinstance(c, dict) else ""
        es_c = idq.upper().startswith("C")
        pts = PUNTOS_C if es_c else PUNTOS_A
        marcada = resp.get(idq)
        acierto = marcada == letra
        detalle.append({
            "parte": "C" if es_c else "A", "id": idq, "puntos": pts if acierto else 0.0,
            "max": pts, "marcada": marcada, "clave": letra,
            "estado": "acierto" if acierto else ("blanco" if not marcada else "error"),
        })
        if not acierto:
            errores.append({
                "parte": "C · etapa" if es_c else "A · opción múltiple", "id": idq,
                "alumno": marcada or "(en blanco)", "clave": letra,
                "tipo": "blanco" if not marcada else "error", "fundamento": just,
            })

    # ---- Parte B: término + ejemplo por mitad
    for idb, c in clave["claveB"].items():
        for romano, campo_t, campo_e in (("I", "I_termino", "I_ejemplo"), ("II", "II_termino", "II_ejemplo")):
            k = f"{idb}-{romano}"
            esperado_t = c.get(campo_t, "")
            esperado_e = c.get(campo_e, "")
            dado_t = completar.get(k, "")
            dado_e = asociar.get(k, "")
            ok_t = bool(norm(dado_t)) and norm(dado_t) == norm(esperado_t)
            ok_e = dado_e == esperado_e
            detalle.append({
                "parte": "B", "id": k, "puntos": (PUNTOS_B_TERMINO if ok_t else 0) + (PUNTOS_B_EJEMPLO if ok_e else 0),
                "max": PUNTOS_B_TERMINO + PUNTOS_B_EJEMPLO, "marcada": f"{dado_t or '—'} / {dado_e or '—'}",
                "clave": f"{esperado_t} / {esperado_e}",
                "estado": "acierto" if (ok_t and ok_e) else ("blanco" if not dado_t and not dado_e else "error"),
            })
            if not ok_t:
                errores.append({"parte": "B · completar", "id": k, "alumno": dado_t or "(en blanco)",
                                "clave": esperado_t, "tipo": "blanco" if not dado_t else "error",
                                "fundamento": f"El término del banco que corresponde es «{esperado_t}»."})
            if not ok_e:
                errores.append({"parte": "B · asociar", "id": k, "alumno": dado_e or "(en blanco)",
                                "clave": esperado_e, "tipo": "blanco" if not dado_e else "error",
                                "fundamento": f"El ejemplo que corresponde es el {esperado_e})."})

    # ---- Parte D: dos verdaderas y dos falsas
    for idd, c in clave.get("claveD", {}).items():
        verdaderas = c.get("verdaderas", [])
        marcadas = (parte_d.get(idd) or {}).get("marcadas") or []
        aciertos = len([m for m in marcadas if m in verdaderas])
        pts = PUNTOS_D_TOTAL if aciertos >= 2 else (PUNTOS_D_PARCIAL if aciertos == 1 else 0.0)
        detalle.append({
            "parte": "D", "id": idd, "puntos": pts, "max": PUNTOS_D_TOTAL,
            "marcada": ", ".join(marcadas) or "(en blanco)", "clave": ", ".join(verdaderas),
            "estado": "acierto" if aciertos >= 2 else ("blanco" if not marcadas else "error"),
        })
        if aciertos < 2:
            errores.append({
                "parte": "D · verdaderas y falsas", "id": idd,
                "alumno": ", ".join(marcadas) or "(en blanco)", "clave": ", ".join(verdaderas),
                "tipo": "blanco" if not marcadas else "error", "fundamento": c.get("justificacion", ""),
            })

    totales = {}
    for d in detalle:
        totales[d["parte"]] = totales.get(d["parte"], 0.0) + d["puntos"]
    total = sum(totales.values())
    corte = float(clave.get("aprobacion", 66))
    return {
        "detalle": detalle, "errores": errores, "totales": totales,
        "total": total, "maximo": float(clave.get("total", 110)),
        "corte": corte, "aprobado": total >= corte,
        "nota10": round(total / float(clave.get("total", 110)) * 10, 1),
    }


# --------------------------------------------------------------------------- informes


def informe(alumno: dict, r: dict, entrega: dict, datos: dict) -> str:
    L = []
    nombre = " ".join(x for x in [alumno.get("apellido", ""), alumno.get("nombre", "")] if x).strip() or "(sin nombre)"
    L.append(f"## {nombre} — legajo {alumno.get('legajo', '—')}")
    L.append("")
    L.append(f"- **Intento:** `{entrega.get('intento', '—')}` · **Entregado:** {entrega.get('entregado', '—')} · "
             f"**Comisión:** {alumno.get('comision', '—')}")
    L.append(f"- **Respondidas:** {entrega.get('respondidas', '—')} de {entrega.get('total', '—')}"
             + (f" · **En blanco:** {', '.join(entrega.get('blancos') or [])}" if entrega.get("blancos") else ""))
    L.append("")
    L.append(f"**NOTA: {n2c(r['nota10'])} / 10 · {n2c(r['total'])} / {n2c(r['maximo'])} puntos · "
             f"{'APROBADO' if r['aprobado'] else 'NO APROBADO'}** (corte {n2c(r['corte'])})")
    L.append("")
    L.append("| Parte | Puntos | Máximo |")
    L.append("|---|---|---|")
    for p, nombre_p in (("A", "A · opción múltiple"), ("B", "B · completar y asociar"),
                        ("C", "C · etapas del TP"), ("D", "D · verdaderas y falsas")):
        L.append(f"| {nombre_p} | {n2c(r['totales'].get(p, 0))} | "
                 f"{n2c({'A': 39, 'B': 25, 'C': 36, 'D': 10}[p])} |")
    L.append(f"| **Total** | **{n2c(r['total'])}** | **{n2c(r['maximo'])}** |")
    L.append("")
    if r["errores"]:
        L.append(f"### Errores ({len(r['errores'])})")
        L.append("")
        for e in r["errores"]:
            etiqueta = {"blanco": "○ en blanco", "error": "✗ error"}[e["tipo"]]
            L.append(f"- **{e['id']}** · {e['parte']} · {etiqueta} — marcó `{e['alumno']}`, "
                     f"correspondía `{e['clave']}`")
            if e["fundamento"]:
                L.append(f"  - {e['fundamento']}")
        L.append("")
    else:
        L.append("### Sin errores\n")
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Corrige entregas JSON del examen integrador de IR")
    ap.add_argument("entrada", help="archivo .json o carpeta con entregas")
    ap.add_argument("--registro", help="archivo markdown donde acumular las correcciones")
    ap.add_argument("--resumen", action="store_true", help="imprimir sólo la tabla de notas")
    args = ap.parse_args()

    if not CLAVE.exists():
        sys.exit(f"No encuentro la clave en claro: {CLAVE}")
    clave = json.loads(CLAVE.read_text(encoding="utf-8"))
    datos = leer_datos_examen()

    entrada = pathlib.Path(args.entrada)
    archivos = sorted(entrada.glob("*.json")) if entrada.is_dir() else [entrada]
    if not archivos:
        sys.exit(f"No hay archivos .json en {entrada}")

    resultados = []
    for f in archivos:
        try:
            entrega = json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:
            print(f"⚠ {f.name}: no se pudo leer ({e})")
            continue
        examen = str(entrega.get("examen", ""))
        if "EXAMEN2" not in examen.upper():
            print(f"⚠ {f.name}: la entrega es de «{examen or 'examen desconocido'}», "
                  f"no del final integrador (IR-EXAMEN2-FIZZ). La salteo.")
            continue
        r = corregir(entrega, clave, datos)
        resultados.append((entrega.get("alumno") or {}, r, entrega, f.name))

    if not resultados:
        sys.exit("No se corrigió ninguna entrega.")

    resultados.sort(key=lambda x: (-x[1]["total"], x[0].get("apellido", "")))

    print("=" * 78)
    print("FINAL INTEGRADOR · INGENIERÍA DE REQUERIMIENTOS · corrección de entregas")
    print("=" * 78)
    print()
    print("| # | Alumno | Legajo | A /39 | B /25 | C /36 | D /10 | Total | Nota | Veredicto |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for i, (al, r, _, _) in enumerate(resultados, 1):
        nombre = " ".join(x for x in [al.get("apellido", ""), al.get("nombre", "")] if x).strip() or "(sin nombre)"
        t = r["totales"]
        print(f"| {i} | {nombre} | {al.get('legajo', '—')} | {n2c(t.get('A', 0))} | {n2c(t.get('B', 0))} | "
              f"{n2c(t.get('C', 0))} | {n2c(t.get('D', 0))} | {n2c(r['total'])} | {n2c(r['nota10'])} | "
              f"{'Aprobado' if r['aprobado'] else 'No aprobado'} |")
    print()

    if not args.resumen:
        for al, r, entrega, _ in resultados:
            print()
            print(informe(al, r, entrega, datos))

    if args.registro:
        reg = pathlib.Path(args.registro)
        reg.parent.mkdir(parents=True, exist_ok=True)
        with reg.open("a", encoding="utf-8") as fh:
            fh.write("\n\n---\n\n")
            for al, r, entrega, origen in resultados:
                fh.write(informe(al, r, entrega, datos) + "\n")
        print(f"\nRegistro actualizado: {reg}")


if __name__ == "__main__":
    main()
