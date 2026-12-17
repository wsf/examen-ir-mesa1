"""Corrige un PDF de entrega de los exámenes de IR.

Entiende los dos formatos de código de entrega:
  IR1-...  final / recuperatorio  (12 de opción múltiple + coloquio)
  IR2-...  final integrador 2026  (13 A + 5 B de completar y asociar + 6 C)

El código viene en base64 y el PDF puede cortarlo o partirlo en varias líneas,
así que se prueban varios alineamientos hasta decodificar algo útil.

Uso:  python3 herramientas/corregir_pdf.py "<archivo.pdf>"
"""
import base64
import json
import pathlib
import re
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CLAVE = json.loads((RAIZ / "banco/clave.json").read_text(encoding="utf-8"))
BANCO = {q["id"]: q for q in json.loads((RAIZ / "banco/preguntas.json").read_text(encoding="utf-8"))}
CLAVE_E2 = json.loads((RAIZ / "docente/clave-examen2.json").read_text(encoding="utf-8"))

# datos del examen2 (enunciados y clases): se leen del datos.js público con node
DATOS_E2 = json.loads(subprocess.run(
    ["node", "-e", "global.window={};require('./examen2/datos.js');process.stdout.write(JSON.stringify(window.EXAM))"],
    cwd=RAIZ, capture_output=True, text=True, check=True).stdout)


def norm(s):
    import unicodedata
    s = str(s or "").strip().lower()
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s)


def extraer_json_del_codigo(plano):
    """Junta los tramos base64 del código y decodifica lo que se pueda."""
    i = min([x for x in (plano.find("IR1-"), plano.find("IR2-")) if x >= 0] or [-1])
    trozo = plano[i:] if i >= 0 else plano
    runs = re.findall(r"[A-Za-z0-9+/]{16,}={0,2}", trozo)
    for blob in ("".join(runs), trozo):
        for off in range(4):
            for fin in range(0, 4):
                cand = blob[off:]
                if fin:
                    cand = cand[:len(cand) - fin]
                try:
                    d = base64.urlsafe_b64decode(cand + "===").decode("utf-8", "ignore")
                except Exception:
                    continue
                if '"respuestas"' in d or '"completar"' in d:
                    return d
    return ""


def datos_del_alumno(texto, pdf, codigo_json):
    """Nombre y legajo: del código, del comprobante o del nombre del archivo."""
    nombre = legajo = ""
    m = re.search(r'"alumno":\{[^}]*\}', codigo_json)
    if m:
        try:
            al = json.loads(m.group(0).replace('"alumno":', ""))
            nombre, legajo = (al.get("nombre") or "").strip(), (al.get("legajo") or "").strip()
        except Exception:
            pass
    if not nombre:
        m = re.search(r"Entrega de\s+(.+?)\s*\n\s*Legajo:\s*([^\s·]+)", texto)
        if m:
            nombre, legajo = m.group(1).strip(), m.group(2).strip()
    if not nombre:
        m = re.search(r"Alumno/a\s*\n?\s*(.+?)\s*\n", texto)
        if m:
            nombre = m.group(1).strip()
    if not legajo:
        m = re.search(r"Legajo\s*\n?\s*([^\s\n]+)", texto)
        if m:
            legajo = m.group(1).strip()
    if not nombre or nombre.lower().startswith("(sin"):
        nombre = re.sub(r"^Ingenier[ií]a de Requerimientos · [^-]*-\s*", "", pdf.stem)
        nombre = re.sub(r"\s*\(\d+\)$", "", nombre).strip()
    if legajo in ("", "—", "Legajo:"):
        legajo = "(no consignado)"
    return nombre, legajo


# ---------------------------------------------------------------- examen2
def corregir_examen2(pdf, texto, codigo_json):
    try:
        p = json.loads(codigo_json[codigo_json.index("{"): codigo_json.rindex("}") + 1])
    except Exception:
        p = {}
    # tolerante a truncación: se leen los pares aunque falte el cierre del JSON
    def pares(campo):
        m = (re.search(r'"' + campo + r'"\s*:\s*\{(.*?)\}', codigo_json, re.S)
             or re.search(r'"' + campo + r'"\s*:\s*\{(.*)$', codigo_json, re.S))
        return dict(re.findall(r'"([^"]+)"\s*:\s*"([^"]*)"', m.group(1))) if m else {}

    resp = p.get("respuestas") or pares("respuestas")
    comp = p.get("completar") or pares("completar")
    asoc = p.get("asociar") or pares("asociar")
    nombre, legajo = datos_del_alumno(texto, pdf, codigo_json)
    fecha = p.get("fecha") or "—"

    print("=" * 80)
    print(f"ALUMNO: {nombre}  |  Legajo {legajo}  |  {fecha}")
    print("INSTANCIA: FINAL INTEGRADOR 2026 (examen2)")
    print("=" * 80)

    # ---- Parte A
    print("\nPARTE A · opción múltiple (3 puntos cada una)")
    print(f"{'#':>3} {'ID':<4} {'Alumno':<7} {'Clave':<6} {'':<5} Clase")
    pa, err_a = 0, []
    for i, q in enumerate(DATOS_E2["parteA"], 1):
        al = resp.get(q["id"], "")
        cl = (CLAVE_E2["clave"].get(q["id"]) or {}).get("letra", "")
        ok = al == cl
        if ok:
            pa += 3
        else:
            err_a.append((q["id"], q["clase"], al, cl))
        print(f"{i:>3} {q['id']:<4} {al or '—':<7} {cl:<6} {'OK' if ok else 'MAL':<5} {q['clase']}")

    # ---- Parte B
    print("\nPARTE B · completar y asociar (1,5 por término + 1 por asociación)")
    pb = 0
    err_b = []
    for b in DATOS_E2["parteB"]:
        clb = CLAVE_E2["claveB"].get(b["id"], {})
        print(f"  {b['id']} · {b['clase']}")
        for e in b["espacios"]:
            k = b["id"] + "-" + e["id"]
            termino = norm(comp.get(k, ""))
            esperado = norm(clb.get(e["id"] + "_termino", ""))
            ok_t = termino and termino == esperado
            asoc_a = asoc.get(k, "")
            ok_a = asoc_a and asoc_a == clb.get(e["id"] + "_ejemplo", "")
            pb += (1.5 if ok_t else 0) + (1 if ok_a else 0)
            print(f"     {e['id']}: «{comp.get(k,'—')}» → esperado «{clb.get(e['id']+'_termino','')}» "
                  f"{'OK' if ok_t else 'MAL'} · ejemplo {asoc_a or '—'} "
                  f"(esperado {clb.get(e['id']+'_ejemplo','')}) {'OK' if ok_a else 'MAL'}")
            if not (ok_t and ok_a):
                err_b.append((b["id"] + "-" + e["id"], e["texto"], comp.get(k, ""), clb.get(e["id"] + "_termino", "")))

    # ---- Parte C
    print("\nPARTE C · simulación del TP (6 puntos por etapa)")
    print(f"{'#':>3} {'ID':<4} {'Alumno':<7} {'Clave':<6} {'':<5} Clase")
    pc, err_c = 0, []
    for i, e in enumerate(DATOS_E2["parteC"]["etapas"], 1):
        al = resp.get(e["id"], "")
        cl = (CLAVE_E2["clave"].get(e["id"]) or {}).get("letra", "")
        ok = al == cl
        if ok:
            pc += 6
        else:
            err_c.append((e["id"], e["clase"], al, cl))
        print(f"{i:>3} {e['id']:<4} {al or '—':<7} {cl:<6} {'OK' if ok else 'MAL':<5} {e['clase']}")

    total = pa + pb + pc
    print()
    print(f"PARTE A: {pa:.2f} / 39   PARTE B: {pb:.2f} / 25   PARTE C: {pc:.2f} / 36")
    print(f"TOTAL: {total:.2f} / 100   →   {'APROBADO' if total >= 60 else 'NO APROBADO'} (corte 60)")

    if err_a or err_b or err_c:
        print("\nERRORES:")
        for qid, clase, al, cl in err_a + err_c:
            print(f"  {qid} ({clase}): marcó {al or '—'}, era {cl}.")
        for k, texto, al, esp in err_b:
            print(f"  {k} ({texto}): escribió «{al or '—'}», era «{esp}».")
    return {"instancia": "examen2", "nombre": nombre, "legajo": legajo,
            "parteA": pa, "parteB": pb, "parteC": pc, "total": total,
            "errores": err_a + err_c + err_b}


# ---------------------------------------------------------------- final / recuperatorio
def corregir_ir1(pdf, texto, codigo_json):
    respuestas, coloquio = {}, {}
    mr = re.search(r'"respuestas"\s*:\s*\{(.*?)\}', codigo_json, re.S) or re.search(r'"respuestas"\s*:\s*\{(.*)$', codigo_json, re.S)
    if mr:
        respuestas = dict(re.findall(r'"(\d+)"\s*:\s*"([A-D])"', mr.group(1)))
    mc = re.search(r'"coloquio"\s*:\s*\{(.*)', codigo_json, re.S)
    if mc:
        for par in re.findall(r'"(\d)":"((?:[^"\\]|\\.)*)"', mc.group(1)):
            coloquio[par[0]] = par[1].encode().decode("unicode_escape", "ignore")
    for k, bloque in re.findall(r"Consigna (\d)\s*\n(.+?)(?=\n\s*Consigna \d|\n\s*Criterios de evaluación)", texto, re.S):
        if k in coloquio:
            continue
        lineas = [l.strip() for l in bloque.split("\n") if l.strip()]
        if lineas and ("Identificá" in lineas[0] or "Formulá" in lineas[0] or "Planteá" in lineas[0]):
            lineas = lineas[1:]
        coloquio[k] = " ".join(lineas)

    nombre, legajo = datos_del_alumno(texto, pdf, codigo_json)
    m = re.search(r"Fecha:\s*([\d-]+)\s*·\s*Respondidas:\s*([\d/]+)", texto)
    fecha = m.group(1) if m else "—"
    respondidas = m.group(2) if m else "—"

    es_recup = "recuperatorio-mesa1" in texto or "Naturaleza del software" in texto
    seccion = "mesa1" if es_recup else "final2026"
    ids = [f"R{i:02d}" for i in range(1, 13)] if es_recup else [f"A{i:02d}" for i in range(1, 13)]

    print("=" * 78)
    print(f"ALUMNO: {nombre}  |  Legajo {legajo}  |  {fecha}  |  {respondidas} respondidas")
    print(f"INSTANCIA: {'RECUPERATORIO' if es_recup else 'FINAL'}")
    print("=" * 78)
    print(f"{'#':>3} {'ID':<5} {'Alumno':<7} {'Clave':<6} {'':<5} Tema")
    bien, mal = [], []
    for i, qid in enumerate(ids, 1):
        marcada = respuestas.get(str(i), "—")
        v = CLAVE[seccion][qid]
        correcta = v["letra"] if isinstance(v, dict) else v
        tema = (v.get("tema") if isinstance(v, dict) else "") or BANCO.get(qid, {}).get("tema", "")
        just = v.get("justificacion", "") if isinstance(v, dict) else ""
        ok = marcada == correcta
        (bien if ok else mal).append((i, qid, marcada, correcta, tema, just))
        print(f"{i:>3} {qid:<5} {marcada:<7} {correcta:<6} {'OK' if ok else 'MAL':<5} {tema}")

    n = len(bien)
    print()
    print(f"ACIERTOS: {n}/{len(ids)}   NOTA = {n}/{len(ids)} x 10 = {round(n / len(ids) * 10, 2)}")
    if mal:
        print("\nERRORES:")
        for i, qid, marcada, correcta, tema, just in mal:
            print(f"  {i}. {tema} — marcó {marcada}, era {correcta}. {just}")
    if coloquio:
        print("\nCOLOQUIO:")
        for k in sorted(coloquio, key=lambda x: int(x)):
            print(f"  --- Consigna {k} ---")
            print("  " + coloquio[k].replace("\n", "\n  "))
    return {"instancia": "recuperatorio" if es_recup else "final", "nombre": nombre, "legajo": legajo,
            "aciertos": n, "nota": round(n / len(ids) * 10, 2), "errores": mal, "coloquio": coloquio}


def corregir(pdf):
    pdf = pathlib.Path(pdf)
    texto = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True).stdout
    plano = re.sub(r"\s+", "", texto)
    crudo = extraer_json_del_codigo(plano)
    if not crudo:
        print("✗ No pude leer el código de entrega del PDF.")
        print("  Verificá que el PDF incluya la página del comprobante con el código.")
        return None
    if '"completar"' in crudo or "IR-EXAMEN2" in crudo:
        return corregir_examen2(pdf, texto, crudo)
    return corregir_ir1(pdf, texto, crudo)


if __name__ == "__main__":
    corregir(sys.argv[1])
