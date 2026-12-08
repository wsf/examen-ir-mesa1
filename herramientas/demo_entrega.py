#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera una ENTREGA FICTICIA para probar la app docente.

No usa la clave real: las respuestas son un patrón arbitrario (A,B,C,D repetido),
así que sirve para ver errores y aciertos sin filtrar nada.

Uso:
    python3 herramientas/demo_entrega.py [ruta_salida.json]
"""
import json
import os
import sys
from datetime import datetime

EXAMEN = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "examenes", "final2026.json")
salida = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Downloads/demo-entrega-alumno.json")

with open(EXAMEN, encoding="utf-8") as fh:
    examen = json.load(fh)

patron = "ABCD"
respuestas = {}
for i, qid in enumerate(examen["preguntas"]):
    respuestas[qid] = patron[i % 4]

blancos = [examen["preguntas"][4], examen["preguntas"][17]]      # dos en blanco
for qid in blancos:
    respuestas.pop(qid, None)

desarrollos = {
    "B01": ("Problema: la espera mediana de una decisión de beca (Acta 2 de la secretaría, v3). "
            "Fuente: entrevista con la secretaría y expedientes 2025. Actor con poder de decisión: la directora "
            "de la secretaría. Actor que soporta el impacto: el operador de recepción. Tarea de cada lado de la "
            "frontera: dentro, registrar y notificar la decisión; fuera, ejecutar el pago en tesorería. "
            "Hipótesis: la demora se origina en la documentación parcial, no en la revisión. Técnicas: observación "
            "de recepciones y entrevistas a postulantes que abandonaron."),
    "B02": ("Término: «liberar cupo». Ejemplo de uso: al anular una reserva confirmada, Agenda libera el cupo. "
            "LEL: Liberar cupo. Noción: el cupo de una reserva anulada vuelve a estar disponible. Impacto: Agenda "
            "puede asignarlo a otra persona. RF: al registrar la anulación de una reserva confirmada, el sistema "
            "habilita el cupo para reasignación. RNF: p95 ≤ 2 s con 60 anulaciones/min durante 20 min. "
            "Supuesto: la agenda publica la disponibilidad al instante; se comprueba contra el registro de reservas."),
    "B03": ("RF-07 del TP (v2): emitir una sugerencia cuando las existencias queden por debajo del mínimo. "
            "Evidencia: acta de la reunión con responsables de stock. Historia: como responsable de stock quiero "
            "recibir la sugerencia antes del quiebre para no perder ventas. Escenario: el lunes a las 9, con "
            "existencias 9 y mínimo 10, el sistema muestra la sugerencia y el responsable la revisa. "
            "Caso de uso: Revisar sugerencia; excepción: dos sucursales piden el mismo remanente."),
    "B04": ("Cadena: N-02 (evitar quiebres) → RF-07 → CA-07 → prueba 12 de la entrega. Vínculos que existen en la "
            "entrega: RF-07 → CA-07 y CA-07 → prueba. Reconstruí el vínculo con la necesidad de origen. "
            "Verificación que pasa y el usuario rechaza: el sistema emite la sugerencia en 1,8 s (cumple el RNF) "
            "pero la muestra después del cierre del depósito, así que el responsable no puede actuar. "
            "Validación: walkthrough con responsables de stock; si rechazan, revisaría la regla de negocio y la "
            "ventana horaria de la sugerencia."),
    "B05": "",
}

payload = {
    "v": 1, "examen": examen["id"], "titulo": examen["titulo"],
    "intento": "F26-DEMO0001",
    "alumno": {"nombre": "Alumno/a de prueba (ficticio)", "legajo": "0000",
               "comision": "Demo · Equipo 0", "condicion": "Regular"},
    "iniciado": "2026-12-08T10:00:00.000Z",
    "entregado": datetime.now().isoformat(timespec="seconds"),
    "respuestas": respuestas, "desarrollos": desarrollos, "uso_ia": {},
    "blancos": blancos, "marcadas": [examen["preguntas"][0]],
    "orden_opciones": {qid: ["B", "A", "D", "C"] for qid in examen["preguntas"]},
    "politica_ia": examen["config"]["politica_ia"],
}
payload["comprobante"] = {
    "id": payload["intento"], "hash": "hDEMO0001",
    "respondidas": len(examen["preguntas"]) + len(examen["desarrollos"]) - len(blancos) - 1,
    "total": len(examen["preguntas"]) + len(examen["desarrollos"]), "blancos": len(blancos) + 1,
}

os.makedirs(os.path.dirname(os.path.abspath(salida)), exist_ok=True)
with open(salida, "w", encoding="utf-8") as fh:
    json.dump(payload, fh, ensure_ascii=False, indent=2)
print("Entrega ficticia ->", salida)
print("  respuestas:", len(respuestas), "| en blanco:", blancos, "+ B05")
