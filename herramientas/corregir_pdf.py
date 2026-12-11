"""Corrige un PDF de entrega del examen de IR (final o recuperatorio).

Lee el código de entrega del PDF (base64, que puede venir cortado o con otro
alineamiento), saca las respuestas y el coloquio, y compara contra la clave.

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


def extraer_json_del_codigo(plano):
    """Junta los tramos base64 del código de entrega y decodifica lo que se pueda."""
    i = plano.find("IR1-")
    trozo = plano[i:] if i >= 0 else plano
    runs = re.findall(r"[A-Za-z0-9+/]{40,}={0,2}", trozo)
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
                if '"respuestas"' in d or '"coloquio"' in d:
                    return d
    return ""


def corregir(pdf):
    texto = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True).stdout
    plano = re.sub(r"\s+", "", texto)
    crudo = extraer_json_del_codigo(plano)

    respuestas, coloquio = {}, {}
    mr = re.search(r'"respuestas":\{[^}]*\}', crudo)
    if mr:
        respuestas = json.loads("{" + mr.group(0) + "}")["respuestas"]
    mc = re.search(r'"coloquio":\{(.*)', crudo, re.S)
    if mc:
        for par in re.findall(r'"(\d)":"((?:[^"\\]|\\.)*)"', mc.group(1)):
            coloquio[par[0]] = par[1].encode().decode("unicode_escape", "ignore")
    # respaldo: lo que se lee en el cuerpo del PDF
    for k, bloque in re.findall(r"Consigna (\d)\s*\n(.+?)(?=\n\s*Consigna \d|\n\s*Criterios de evaluación)", texto, re.S):
        if k in coloquio:
            continue
        lineas = [l.strip() for l in bloque.split("\n") if l.strip()]
        if lineas and ("Identificá" in lineas[0] or "Formulá" in lineas[0] or "Planteá" in lineas[0]):
            lineas = lineas[1:]          # saco el enunciado
        coloquio[k] = " ".join(lineas)

    m = re.search(r"Entrega de\s+(.+?)\s*\n\s*Legajo:\s*([^\s·]+)", texto)
    nombre = (m.group(1).strip() if m else "")
    legajo = (m.group(2).strip() if m else "")
    if not nombre or nombre.lower().startswith("(sin"):
        nombre = re.sub(r"^Ingenier[íi]a de Requerimientos · Examen Final Mesa 1\s*-\s*", "", pdf.stem)
        nombre = re.sub(r"\s*\(\d+\)$", "", nombre).strip()
    if legajo in ("", "—"):
        legajo = "(no consignado)"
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
    return {"nombre": nombre, "legajo": legajo, "respuestas": respuestas,
            "coloquio": coloquio, "instancia": "recuperatorio" if es_recup else "final",
            "aciertos": n, "nota": round(n / len(ids) * 10, 2), "errores": mal}


if __name__ == "__main__":
    corregir(pathlib.Path(sys.argv[1]))
