#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Registra una respuesta de opción múltiple o un desarrollo en la entrega.
Uso:
    python3 registrar.py <ruta_entrega.json> resp A01 B
    python3 registrar.py <ruta_entrega.json> des B01 "texto libre..."
    python3 registrar.py <ruta_entrega.json> estado completado
"""
import json, sys

ruta = sys.argv[1]
modo = sys.argv[2]
d = json.load(open(ruta, encoding="utf-8"))

if modo == "resp":
    qid, val = sys.argv[3], sys.argv[4].strip().upper()
    d.setdefault("respuestas", {})[qid] = val
elif modo == "des":
    qid = sys.argv[3]
    val = sys.argv[4]
    prev = d.setdefault("desarrollos", {}).get(qid, "")
    d["desarrollos"][qid] = (prev + "\n" + val).strip() if prev else val
elif modo == "estado":
    d["estado"] = sys.argv[3]
elif modo == "blancos":
    d["blancos"] = json.loads(sys.argv[3])

json.dump(d, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("OK", modo, "| respuestas:", d.get("respuestas"), "| desar:", list(d.get("desarrollos", {}).keys()))
