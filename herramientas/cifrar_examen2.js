/* Cifra la clave del examen2 con la clave docente (AES-256-GCM + PBKDF2-SHA256).
   Uso:  node herramientas/cifrar_examen2.js "<clave docente>"
   Escribe: examen2/clave-cifrada.json  (público, cifrado)
            docente/clave-examen2.json (privado, en claro: NO se publica) */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const RAIZ = path.resolve(__dirname, "..");
const clave = process.argv[2] || "ir2026ir";

const SECRETO = {
  v: 2,
  examen: "examen2",
  aprobacion: 66,
  total: 110,
  baremo: "A: 3 puntos por acierto (39). B: 1,5 por término y 1 por asociación, 5 por ejercicio (25). C: 6 puntos por etapa (36). D: 2 puntos por pregunta si marca las dos verdaderas, 1 si acierta una (10). Sin descuento por error. En B se admiten mayúsculas y variantes sin tilde.",
  clave: {
    A1: { letra: "B", justificacion: "La fecha determina qué reglas y datos deben acompañar al programa." },
    A2: { letra: "D", justificacion: "La herramienta reduce trabajo de construcción (accidental). La precedencia depende del dominio (esencial)." },
    A3: { letra: "A", justificacion: "La estabilidad permite anticipar pruebas y la incertidumbre requiere aprendizaje." },
    A4: { letra: "C", justificacion: "La proporción surge del registro: 18 de 60 es el 30 %. No se conocen causas ni promedio." },
    A5: { letra: "B", justificacion: "La garantía externa (W) cubre el tramo entre envío y recepción." },
    A6: { letra: "D", justificacion: "La triangulación (observar y cotejar con el registro y la autorización) permite comprobar qué pasó en cada operación." },
    A7: { letra: "A", justificacion: "El límite incluye la igualdad: 189 más la que tarda exactamente 2 s son 190, que es el 95 % de 200. Cumple." },
    A8: { letra: "C", justificacion: "Hay condición (legajo ausente del padrón) y respuesta observable (rechaza e informa el motivo)." },
    A9: { letra: "A", justificacion: "El visado precede a las dos acciones de secretaría; se conservan los agentes." },
    A10: { letra: "D", justificacion: "El impacto es la consecuencia en el dominio: el laboratorio impide emitir el informe." },
    A11: { letra: "B", justificacion: "La validación con el usuario descubre una necesidad omitida aunque los documentos concuerden entre sí." },
    A12: { letra: "C", justificacion: "El fallo ocurre durante el flujo y tiene un punto de retorno: es un flujo alternativo." },
    A13: { letra: "D", justificacion: "Auditoría (3) más exportación (5) ocupa 8 horas y respeta la dependencia; el cliente prioriza exportar sobre el tablero." },
    C1: { letra: "B", justificacion: "12 de 80 es el 15 %; la mitad es 7,5 % y se mantiene la población de reservas confirmadas." },
    C2: { letra: "C", justificacion: "La evidencia alcanza a nueve incidentes documentados; los otros tres requieren reconstrucción." },
    C3: { letra: "A", justificacion: "Rechazar 11 a 13 invade el intervalo (superposición real) y aceptar 12 a 13 toca el extremo (límite permitido)." },
    C4: { letra: "D", justificacion: "La prueba debe comprobar tanto el estado persistido como lo informado a cada solicitante: una sola confirmación y aviso de conflicto." },
    C5: { letra: "B", justificacion: "Se conserva la reserva pendiente de reasignación, se retira el equipo de circulación y se registra el aviso enviado." },
    C6: { letra: "C", justificacion: "El nuevo margen cambia el límite probado en C3 y exige identificar reglas, reservas y pruebas afectadas, acordar la transición y someter el cambio a aprobación." }
  },
  claveD: {
    D1: { verdaderas: ["A", "D"], justificacion: "El software abarca programas, datos, documentación y conocimiento del dominio; la tabla de convenios por fecha es parte de ese conocimiento. El ejecutable solo no reconstruye una liquidación histórica." },
    D2: { verdaderas: ["B", "C"], justificacion: "La dificultad esencial viene del problema y del acuerdo sobre su significado; las herramientas y los lenguajes atacan la accidental. Un lenguaje expresivo no resuelve lo esencial." },
    D3: { verdaderas: ["A", "C"], justificacion: "Entrevistar solo a quienes completaron el trámite sesga la muestra; la observación revela reglas que la entrevista omite. Una encuesta a los jefes no reconstruye las excepciones del mostrador." },
    D4: { verdaderas: ["B", "D"], justificacion: "Un requisito no funcional exige medida, umbral y condiciones; «responder rápido» no es verificable. El umbral con su población sí forma parte del requisito, y un funcional necesita comportamiento observable." },
    D5: { verdaderas: ["A", "B"], justificacion: "La trazabilidad hacia atrás reconstruye el origen del requisito y acota el impacto de un cambio. La hacia adelante enlaza con el diseño y las pruebas, y un cambio de norma obliga a analizar el impacto." }
  },
  claveB: {
    B1: { I_termino: "necesidad", I_ejemplo: "b", II_termino: "deseo", II_ejemplo: "a" },
    B2: { I_termino: "funcional", I_ejemplo: "a", II_termino: "no funcional", II_ejemplo: "b" },
    B3: { I_termino: "noción", I_ejemplo: "b", II_termino: "impacto", II_ejemplo: "a" },
    B4: { I_termino: "verificación", I_ejemplo: "a", II_termino: "validación", II_ejemplo: "b" },
    B5: { I_termino: "hacia atrás", I_ejemplo: "b", II_termino: "hacia adelante", II_ejemplo: "a" }
  }
};

// guardo la clave en claro SOLO en docente/ (gitignoreado)
const dirDocente = path.join(RAIZ, "docente");
fs.mkdirSync(dirDocente, { recursive: true });
fs.writeFileSync(path.join(dirDocente, "clave-examen2.json"),
  JSON.stringify(SECRETO, null, 2) + "\n", "utf8");

// cifrado
const iter = 210000;
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(Buffer.from(clave, "utf8"), salt, iter, 32, "sha256");
const c = crypto.createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(SECRETO), "utf8")), c.final()]);
const tag = c.getAuthTag();

const blob = {
  v: 1,
  kdf: "PBKDF2-SHA256",
  iter: iter,
  cifrado: "AES-256-GCM",
  salt: salt.toString("base64"),
  iv: iv.toString("base64"),
  tag: tag.toString("base64"),
  ct: ct.toString("base64")
};
const dirExamen = path.join(RAIZ, "examen2");
fs.mkdirSync(dirExamen, { recursive: true });
fs.writeFileSync(path.join(dirExamen, "clave-cifrada.json"), JSON.stringify(blob, null, 2) + "\n", "utf8");

console.log("clave en claro  -> docente/clave-examen2.json (privado)");
console.log("clave cifrada   -> examen2/clave-cifrada.json (" + ct.length + " bytes cifrados)");
console.log("A (13) + C (6) = " + Object.keys(SECRETO.clave).length + " respuestas · B = " + Object.keys(SECRETO.claveB).length + " ejercicios");
