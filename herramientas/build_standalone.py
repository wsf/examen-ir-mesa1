#!/usr/bin/env python3
"""Genera una versión de archivo único (HTML autocontenido) del examen.

Uso:  python3 build_standalone.py
Salida: examen-ir-mesa1-standalone.html  (CSS y JS embebidos, sin la clave)
"""
import pathlib
import re

BASE = pathlib.Path(__file__).resolve().parent
html = (BASE / "index.html").read_text(encoding="utf-8")
css = (BASE / "styles.css").read_text(encoding="utf-8")
data = (BASE / "exam-data.js").read_text(encoding="utf-8")
app = (BASE / "app.js").read_text(encoding="utf-8")

# Nunca embeber una clave en el archivo distribuible
for patron in (r"AABCACBCACACCDACDBCD",):
    for nombre, texto in (("css", css), ("data", data), ("app", app), ("html", html)):
        if re.search(patron, texto):
            raise SystemExit(f"ABORTADO: se detectó una clave de respuestas en {nombre}")

# los assets pueden venir versionados (styles.css?v=...): se tolera la query
html = re.sub(r'<link rel="stylesheet" href="styles\.css(\?[^"]*)?">', lambda m: f"<style>\n{css}\n</style>", html)
html = re.sub(r'<script src="exam-data\.js(\?[^"]*)?"></script>\s*<script src="app\.js(\?[^"]*)?"></script>',
              lambda m: f"<script>\n{data}\n</script>\n<script>\n{app}\n</script>", html)
html = html.replace("<title>", "<!-- Versión de archivo único: no requiere servidor ni internet -->\n<title>")

out = BASE / "examen-ir-mesa1-standalone.html"
out.write_text(html, encoding="utf-8")
print(f"OK -> {out}  ({out.stat().st_size} bytes)")
