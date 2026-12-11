"""Genera el .md con las respuestas de los dos exámenes de IR (para corregir)."""
import json
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "docente/respuestas-final-y-recuperatorio.md"

banco = {q["id"]: q for q in json.loads((RAIZ / "banco/preguntas.json").read_text(encoding="utf-8"))}
clave = json.loads((RAIZ / "banco/clave.json").read_text(encoding="utf-8"))
desarrollos = json.loads((RAIZ / "banco/clave-desarrollos.json").read_text(encoding="utf-8"))
enunciados = {d["id"]: d for d in json.loads((RAIZ / "banco/desarrollos.json").read_text(encoding="utf-8"))}

L = []
w = L.append

w("# Respuestas de los dos exámenes")
w("")
w("**Ingeniería de Requerimientos · 2026 · Facultad de Tecnología Informática (UAI)**")
w("")
w("Documento de corrección. Trae, para cada examen: el listado de respuestas correctas, el detalle "
  "de cada pregunta con su justificación, los criterios de la parte de desarrollo y la escala de notas.")
w("")
w("> **Uso docente.** No se publica: la clave no va al sitio ni al repositorio público.")
w("")
w("---")
w("")


def letra_de(seccion, qid):
    v = clave.get(seccion, {}).get(qid)
    if isinstance(v, str):
        return v, "", ""
    if isinstance(v, dict):
        return v.get("letra", ""), v.get("tema", ""), v.get("justificacion", "")
    return "", "", ""


def bloque_mc(titulo, seccion, ids, puntaje_txt, intro=""):
    w(f"## {titulo}")
    w("")
    if intro:
        w(intro)
        w("")
    w(f"**{len(ids)} preguntas · {puntaje_txt}**")
    w("")
    # tabla resumen
    w("| # | ID | Tema | Correcta |")
    w("|---|---|---|---|")
    for i, qid in enumerate(ids, 1):
        letra, tema, _ = letra_de(seccion, qid)
        tema = tema or banco.get(qid, {}).get("tema", "")
        w(f"| {i} | {qid} | {tema} | **{letra}** |")
    w("")
    # detalle
    w("### Detalle pregunta por pregunta")
    w("")
    for i, qid in enumerate(ids, 1):
        q = banco.get(qid, {})
        letra, tema, just = letra_de(seccion, qid)
        w(f"#### {i}. `{qid}` — {tema or q.get('tema', '')}")
        w("")
        w(f"**Pregunta.** {q.get('texto', '(sin texto)')}")
        w("")
        ops = q.get("opciones", {})
        pares = sorted(ops.items()) if isinstance(ops, dict) else list(zip("ABCD", ops))
        for k, op in pares:
            marca = "✅" if k == letra else "▫️"
            w(f"- {marca} **{k})** {op}")
        w("")
        w(f"**Correcta: {letra}.** {just}")
        w("")
        caso = q.get("caso", "")
        if caso:
            w(f"*Caso: {caso}.*")
            w("")


# ---------------- FINAL ----------------
fin = json.loads((RAIZ / "examenes/final2026.json").read_text(encoding="utf-8"))
pt = fin["puntaje"]
w("# 1. Examen Final · Mesa 1")
w("")
w(f"- 12 preguntas de opción múltiple ({pt['parteA_por_acierto']:.2f} c/u = **{pt['parteA_total']:.2f} pts**)".replace('.', ','))
w(f"- 3 consignas de desarrollo ({pt['parteB_por_consigna']:.2f} c/u = **{pt['parteB_total']:.2f} pts**)".replace('.', ','))
w(f"- Total **{pt['parteA_total'] + pt['parteB_total']:.2f} pts** · aprueba con **6,00**".replace('.', ','))
w("- Sin cronómetro · las opciones se mezclan en pantalla (la letra que ve el alumno no es la del banco)")
w("")
w("### Casos del examen")
w("")
for c in fin.get("casos", []):
    w(f"- **{c['titulo']}** — {c['texto'][:150]}{'…' if len(c['texto']) > 150 else ''}")
w("")
bloque_mc("Parte A · Opción múltiple", "final2026", fin["preguntas"],
          f"{pt['parteA_por_acierto']:.2f} c/u = {pt['parteA_total']:.2f} pts".replace('.', ','))
w("### Parte B · Consignas de desarrollo")
w("")
w(f"Cada consigna vale **{pt['parteB_por_consigna']:.2f} pts**. Se corrigen con la rúbrica de tres criterios "
  "(0,40 cada uno con evidencia concreta; 0,20 si es parcial; 0 si falta o es incorrecto).")
w("")
rub = desarrollos.get("rubricaB", {})
for bid in fin["desarrollos"]:
    d = enunciados.get(bid, {})
    w(f"#### `{bid}` · {d.get('titulo', '').split('·')[-1].strip()}")
    w("")
    if d.get("consigna"):
        w(f"**Consigna.** {d['consigna']}")
        w("")
    for crit in rub.get(bid, []):
        w(f"- {crit}")
    w("")
w("---")
w("")

# ---------------- RECUPERATORIO ----------------
rec = json.loads((RAIZ / "examenes/mesa1.json").read_text(encoding="utf-8"))
w("# 2. Recuperatorio · Mesa 1")
w("")
w("- 12 preguntas de opción múltiple")
w("- Coloquio oral sobre una de las respuestas (se pondera aparte)")
w("- **Escala:** nota = (aciertos / 12) × 10, con un decimal")
w("")
bloque_mc("Parte escrita · Opción múltiple", "mesa1", rec["preguntas"], "nota = (aciertos / 12) × 10")
col = rec.get("coloquio", {})
if col:
    w("### Coloquio")
    w("")
    if col.get("intro"):
        w(col["intro"])
        w("")
    if col.get("caso"):
        w(f"**{col.get('casoTitulo', 'Caso')}.** {col['caso']}")
        w("")
    if col.get("consignas"):
        w("**Consignas para el alumno**")
        w("")
        for c in col["consignas"]:
            w(f"- {c}")
        w("")
    if col.get("criterios"):
        w("**Criterios de evaluación**")
        w("")
        for c in col["criterios"]:
            w(f"- {c}")
        w("")
w("---")
w("")

# ---------------- ESCALA ----------------
w("## Escala de notas (los dos exámenes)")
w("")
w("| Examen | Total | Aprueba |")
w("|---|---|---|")
w("| Final · Mesa 1 | 12 × 0,50 + 3 × 1,20 = **9,60** (se informa sobre 10) | 6,00 |")
w("| Recuperatorio | (aciertos / 12) × 10 | 6,00 |")
w("")
w("En el final, la corrección del sitio ya informa la nota del opción múltiple, la de la parte B y la final, "
  "todo sobre 10. En el recuperatorio la parte escrita se puntúa sobre 10 y el coloquio se pondera aparte.")
w("")
w("---")
w("")
w("*Generado desde el banco del repositorio. Si cambia la composición de un examen, regenerá este archivo.*")

SALIDA.parent.mkdir(exist_ok=True)
texto = "\n".join(L) + "\n"
import re as _re
texto = _re.sub(r"(\d)\.(\d\d)\b", r"\1,\2", texto)
SALIDA.write_text(texto, encoding="utf-8")
print(f"escrito: {SALIDA} ({len(L)} líneas)")
