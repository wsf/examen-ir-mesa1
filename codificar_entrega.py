#!/usr/bin/env python3
"""Convierte un JSON de respuestas en el código de entrega IR1- (base64url).

Uso:
    python3 codificar_entrega.py entrega.json            # imprime el código
    python3 codificar_entrega.py entrega.json --decodificar   # camino inverso

Formato del JSON (el mismo que produce la página web):
{
  "v": 1,
  "examen": "IR-FINAL-MESA1",
  "alumno": {"nombre": "...", "legajo": "...", "fecha": "2026-12-08"},
  "respuestas": {"1": "A", "2": "B", ...},   # 20 entradas
  "coloquio": {"1": "...", "2": "...", "3": "..."},
  "faltantes": []
}
"""
import base64
import json
import sys


def b64url_encode(texto: str) -> str:
    return base64.urlsafe_b64encode(texto.encode("utf-8")).decode("ascii").rstrip("=")


def b64url_decode(codigo: str) -> str:
    codigo = codigo.strip().replace("-", "+").replace("_", "/")
    codigo += "=" * (-len(codigo) % 4)
    return base64.b64decode(codigo).decode("utf-8")


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    ruta = sys.argv[1]
    decodificar = "--decodificar" in sys.argv

    if decodificar:
        crudo = open(ruta, encoding="utf-8").read().strip()
        if crudo.startswith("IR1-"):
            crudo = crudo[4:]
        print(json.dumps(json.loads(b64url_decode(crudo)), ensure_ascii=False, indent=2))
        return 0

    datos = json.load(open(ruta, encoding="utf-8"))
    datos.setdefault("v", 1)
    datos.setdefault("examen", "IR-FINAL-MESA1")
    datos.setdefault("faltantes", [])
    compacto = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    print("IR1-" + b64url_encode(compacto))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
