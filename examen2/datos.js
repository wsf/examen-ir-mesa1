/* Final integrador 2026 · Ingeniería de Requerimientos
   Datos del examen para el alumno. NO contiene respuestas correctas. */
window.EXAM = {
  examenId: "examen2",
  titulo: "Ingeniería de Requerimientos · Final integrador 2026",
  meta: {
    institucion: "FACULTAD Tecnología Informática",
    carrera: "Ingeniería en Sistemas Informáticos",
    asignatura: "Ingeniería de Requerimientos",
    examen: "Final integrador · 2026",
    profesor: "Alejandro Sartorio",
    sede: "Rosario",
    turno: "TM",
    curso: "T1-23-21"
  },
  config: {
    fecha: "____ / ____ / 2026",
    duracion_min: 120,
    puntaje_aprobacion: 66,   // 60 % de 110
    puntaje_total: 110,  // 39 + 25 + 36 + 10 de la Parte D
    politica_ia: ""
  },
  consigna: "El examen tiene cuatro partes: 39 puntos de opción múltiple, 25 de completar y asociar, 36 de simulación del TP Integrador y 10 de afirmaciones verdaderas y falsas. Suma 110 puntos y aprueba con el 60 % (66 puntos). Cada ítem indica el tema y la clase. En la parte B se admiten mayúsculas y variantes sin tilde.",
  partes: [
    { id: "A", titulo: "A · Opción múltiple", puntos: 39, por_item: 3,
      ayuda: "Marcá una sola respuesta por pregunta. Cada acierto vale 3 puntos. Sin descuento por error." },
    { id: "B", titulo: "B · Completar y asociar", puntos: 25, por_item: 5,
      ayuda: "Completá los dos espacios con términos del banco y asociá I y II con los ejemplos a y b. Usá cada ejemplo una vez. Cada término vale 1,5 puntos y cada asociación vale 1 punto." },
    { id: "C", titulo: "C · Simulación del TP Integrador", puntos: 36, por_item: 6,
      ayuda: "Elegí una interpretación por etapa. Cada decisión vale 6 puntos. Los nuevos datos se incorporan aunque hayas elegido otra opción antes." },
    { id: "D", titulo: "D · Afirmaciones verdaderas y falsas", puntos: 10,
      ayuda: "Cada pregunta tiene cuatro afirmaciones: exactamente dos son verdaderas y dos son falsas. Marcá las dos verdaderas. 2 puntos si acertás las dos, 1 si acertás una." }
  ],

  /* ---------------- Parte D · Afirmaciones verdaderas y falsas ---------------- */
  parteD: {
    titulo: "D · Afirmaciones verdaderas y falsas",
    puntos: 10,
    por_pregunta: 2,
    por_acierto: 1,
    instruccion: "Cada pregunta tiene cuatro afirmaciones: exactamente DOS son verdaderas y dos son falsas. " +
      "Marcá las dos verdaderas. Se otorgan 2 puntos si acertás las dos, 1 punto si acertás una y 0 si no acertás ninguna.",
    preguntas: [
      { id: "D1", clase: "Clase 1 · Software y conocimiento",
        enunciado: "Sobre qué es el software y qué hace reproducible un resultado:",
        opciones: {
          A: "El software incluye los programas, los datos, la documentación y el conocimiento del dominio.",
          B: "El software es el código fuente que se entrega para compilar.",
          C: "Si se conserva el ejecutable, se puede reconstruir cualquier liquidación del pasado.",
          D: "La tabla de convenios por fecha es parte del conocimiento que hace reproducible una liquidación histórica."
        } },
      { id: "D2", clase: "Clase 2 · Dificultad esencial y accidental",
        enunciado: "Sobre de dónde viene cada dificultad del desarrollo:",
        opciones: {
          A: "La dificultad esencial se resuelve adoptando un lenguaje de programación más expresivo.",
          B: "La dificultad esencial proviene del problema: entender qué se necesita y acordar su significado.",
          C: "Mejorar las herramientas y los lenguajes ataca la dificultad accidental.",
          D: "La dificultad accidental desaparece cuando el equipo incorpora un experto del dominio."
        } },
      { id: "D3", clase: "Clase 6 · Elicitación y sesgo de selección",
        enunciado: "Sobre cómo obtener información confiable de los interesados:",
        opciones: {
          A: "Entrevistar solo a quienes completaron el trámite deja afuera a los que abandonaron.",
          B: "Una encuesta a los jefes de área alcanza para reconstruir las excepciones del mostrador.",
          C: "Observar el trabajo real permite descubrir reglas que la entrevista no menciona.",
          D: "Si el reglamento y la práctica coinciden, no hace falta observar."
        } },
      { id: "D4", clase: "Clase 8 · Calidad de requisitos",
        enunciado: "Sobre qué hace verificable a un requisito:",
        opciones: {
          A: "Un umbral del 95 % con 200 usuarios es un supuesto del entorno y no parte del requisito.",
          B: "Un requisito no funcional necesita medida, umbral y condiciones de medición.",
          C: "Un requisito funcional puede describirse sin indicar el comportamiento observable.",
          D: "«Responder rápido» no es verificable: no se puede decidir si el sistema cumple."
        } },
      { id: "D5", clase: "Clases 12 y 14 · Trazabilidad y gestión de cambios",
        enunciado: "Sobre la trazabilidad y el análisis de impacto:",
        opciones: {
          A: "La trazabilidad hacia atrás permite reconstruir de dónde viene un requisito.",
          B: "Ante un cambio, la trazabilidad acota qué componentes y qué pruebas revisar.",
          C: "La trazabilidad hacia adelante sirve para encontrar el origen del requisito en el acta.",
          D: "Si cambia una norma, basta con editar el texto del requisito afectado."
        } }
    ]
  },

  /* ---------------- Parte A ---------------- */
  parteA: [
    { id: "A1", clase: "Clase 1 · Software y conocimiento",
      texto: "Al migrar un liquidador se conserva el ejecutable. Los importes históricos cambian porque se perdió la tabla de convenios por fecha. ¿Qué permitiría reconstruir una liquidación de 2024?",
      opciones: {
        A: "El manual vigente y el último convenio",
        B: "La versión del programa, los datos de entrada y las reglas vigentes en esa fecha",
        C: "El ejecutable actual y los totales anuales",
        D: "Los casos de prueba del convenio más reciente"
      } },
    { id: "A2", clase: "Clase 2 · Complejidad",
      texto: "Un generador elimina la escritura manual de formularios. Todavía hay que decidir qué convenio prevalece cuando un empleado cambia de sede. ¿Cómo se clasifican las dos dificultades, en ese orden?",
      opciones: {
        A: "Esencial y accidental",
        B: "Ambas esenciales",
        C: "Ambas accidentales",
        D: "Accidental y esencial"
      } },
    { id: "A3", clase: "Clase 3 · Ciclo de vida",
      texto: "La fórmula fiscal está fijada por ley. El circuito de reclamos cambia cada vez que los operadores ven un prototipo. ¿Qué plan aprovecha mejor esa diferencia?",
      opciones: {
        A: "Derivar pruebas de la fórmula desde el inicio e iterar el circuito con operadores",
        B: "Congelar ambos al aprobar el primer prototipo",
        C: "Posponer las pruebas fiscales hasta estabilizar las pantallas",
        D: "Iterar la fórmula y cerrar el circuito en la primera entrevista"
      } },
    { id: "A4", clase: "Clase 4 · Problema y solución",
      texto: "Una escuela pide reconocimiento facial porque 18 de 60 asistentes tardaron más de diez minutos en ingresar. ¿Qué conclusión permiten los datos?",
      opciones: {
        A: "La causa es la identificación manual",
        B: "La biometría debe figurar como restricción",
        C: "El 30 % superó diez minutos y falta investigar la causa",
        D: "La espera promedio superó diez minutos"
      } },
    { id: "A5", clase: "Clase 5 · WRSPM",
      texto: "R exige que el usuario reciba un aviso antes del vencimiento. S exige entregarlo al proveedor 30 minutos antes. ¿Qué propiedad de W permitiría justificar que S alcanza R?",
      opciones: {
        A: "El programa registra el envío",
        B: "El proveedor entrega siempre al destinatario en menos de 30 minutos",
        C: "El servidor ejecuta la tarea cada hora",
        D: "El usuario puede consultar la fecha en pantalla"
      } },
    { id: "A6", clase: "Clase 6 · Elicitación",
      texto: "El jefe afirma que cada devolución lleva firma. En 14 registros falta. ¿Qué estrategia distingue una excepción autorizada de una falla de captura?",
      opciones: {
        A: "Encuestar a los jefes sobre la utilidad de la firma",
        B: "Contar registros sin firma durante otro mes",
        C: "Repetir la entrevista leyendo el reglamento",
        D: "Observar devoluciones y cotejar sus comprobantes con el registro y la autorización"
      } },
    { id: "A7", clase: "Clase 8 · Calidad de requisitos",
      texto: "Se acordó que al menos el 95 % de 200 consultas termine en hasta 2 s con 40 usuarios simultáneos. En esa carga, 189 tardan menos de 2 s, una tarda exactamente 2 s y diez tardan 4 s. ¿Qué dictamen corresponde?",
      opciones: {
        A: "Cumple con 190 de 200",
        B: "Falla con 189 de 200",
        C: "Falla porque el máximo es 4 s",
        D: "Falta el promedio para decidir"
      } },
    { id: "A8", clase: "Clase 9 · SRS IEEE 830",
      texto: "La descripción general ya dice «gestionar becas». ¿Qué texto corresponde a un requisito específico de comportamiento?",
      opciones: {
        A: "La oficina depende del rectorado",
        B: "Se supone disponible el padrón",
        C: "Al recibir un legajo ausente del padrón, el sistema rechazará la solicitud e informará el motivo",
        D: "El propósito es agilizar la adjudicación"
      } },
    { id: "A9", clase: "Clase 10 · Oraciones núcleo",
      texto: "«Una vez visado el acta por la dirección, secretaría publica el resultado y archiva el acta». ¿Qué descomposición conserva agentes y precedencia?",
      opciones: {
        A: "Dirección visa el acta. Luego secretaría publica el resultado y secretaría archiva el acta.",
        B: "Secretaría visa el acta. Dirección publica y archiva.",
        C: "Dirección visa y publica. Secretaría archiva después de publicar.",
        D: "Secretaría publica y archiva. Luego dirección visa."
      } },
    { id: "A10", clase: "Clase 11 · LEL",
      texto: "Una muestra queda «observada» mientras espera revisión. En ese estado el laboratorio bloquea el informe. ¿Qué corresponde al impacto del símbolo «observada»?",
      opciones: {
        A: "Es una muestra en revisión",
        B: "Es un estado transitorio",
        C: "Se aplica a muestras pendientes de dictamen",
        D: "El laboratorio impide emitir el informe"
      } },
    { id: "A11", clase: "Clase 12 · Verificación y validación",
      texto: "Una inspección confirma que dos documentos coinciden. Al simular un cierre, el tesorero demuestra que necesita reabrirlo por orden judicial. ¿Qué reveló la simulación?",
      opciones: {
        A: "Una inconsistencia entre documentos",
        B: "Una necesidad omitida durante la especificación",
        C: "Un error de sintaxis en el caso de uso",
        D: "Una falla de rendimiento"
      } },
    { id: "A12", clase: "Clase 13 · Casos de uso",
      texto: "Al confirmar una compra, el pago falla. Se permite reintentar sin perder el carrito. ¿Cómo documentar el comportamiento?",
      opciones: {
        A: "Como precondición de pago exitoso",
        B: "Como postcondición de compra completada",
        C: "Como flujo alternativo desde el pago que conserva el carrito y vuelve al intento",
        D: "Como un actor secundario llamado Reintento"
      } },
    { id: "A13", clase: "Clase 14 · Priorización",
      texto: "Hay 8 horas. Auditoría obligatoria cuesta 3, exportar cuesta 5 y requiere auditoría, y un tablero cuesta 6. El cliente prioriza exportar sobre el tablero. ¿Qué entrega satisface las restricciones y maximiza esa prioridad?",
      opciones: {
        A: "Tablero solo",
        B: "Auditoría y tablero",
        C: "Exportación sola",
        D: "Auditoría y exportación"
      } }
  ],

  /* ---------------- Parte B ---------------- */
  parteB: [
    { id: "B1", clase: "Clases 4 y 5 · Necesidades",
      banco: ["deseo", "necesidad", "restricción"],
      ejemplos: [
        { id: "a", texto: "El cliente prefiere alertas por chat." },
        { id: "b", texto: "La farmacia necesita evitar dispensaciones duplicadas." }
      ],
      espacios: [
        { id: "I", texto: "Problema que se debe resolver" },
        { id: "II", texto: "Preferencia expresada sin obligación" }
      ] },
    { id: "B2", clase: "Clases 5 y 8 · Requisitos",
      banco: ["funcional", "no funcional", "supuesto"],
      ejemplos: [
        { id: "a", texto: "Emitir un recibo por cobro." },
        { id: "b", texto: "Disponibilidad mensual mínima del 99,8 %." }
      ],
      espacios: [
        { id: "I", texto: "Servicio que debe brindar el sistema" },
        { id: "II", texto: "Atributo medible de calidad" }
      ] },
    { id: "B3", clase: "Clase 11 · Léxico extendido del lenguaje",
      banco: ["impacto", "noción", "sinónimo"],
      ejemplos: [
        { id: "a", texto: "Se suspende el despacho." },
        { id: "b", texto: "Pedido retenido es aquel pendiente de autorización." }
      ],
      espacios: [
        { id: "I", texto: "Significado del símbolo" },
        { id: "II", texto: "Consecuencia en el dominio" }
      ] },
    { id: "B4", clase: "Clase 12 · Revisión",
      banco: ["validación", "priorización", "verificación"],
      ejemplos: [
        { id: "a", texto: "Comparar límites de edad en dos reglas." },
        { id: "b", texto: "Ensayar el ingreso con recepcionistas para confirmar que cubre su tarea." }
      ],
      espacios: [
        { id: "I", texto: "Control de consistencia interna" },
        { id: "II", texto: "Confirmación de adecuación al uso" }
      ] },
    { id: "B5", clase: "Clases 13 y 14 · Trazabilidad",
      banco: ["hacia adelante", "hacia atrás", "línea base"],
      ejemplos: [
        { id: "a", texto: "RF9 conduce a CP4." },
        { id: "b", texto: "RF9 proviene del acta 7." }
      ],
      espacios: [
        { id: "I", texto: "Desde el requisito hasta su origen" },
        { id: "II", texto: "Desde el requisito hasta la evidencia de prueba" }
      ] }
  ],

  /* ---------------- Parte C ---------------- */
  parteC: {
    titulo: "La mediateca",
    intro: "La facultad presta cámaras. Durante abril, 12 de 80 reservas confirmadas quedaron sin equipo al retirar. La dirección pide una app móvil. El equipo analiza los registros y luego ensaya una implementación.",
    etapas: [
      { id: "C1", clase: "Clases 4 y 5 · Objetivo",
        situacion: "",
        pregunta: "La dirección quiere reducir a la mitad la proporción observada. ¿Qué indicador conserva la base de comparación para mayo?",
        opciones: {
          A: "Hasta seis reclamos en mayo",
          B: "Hasta el 7,5 % de reservas confirmadas sin equipo al retirar en mayo",
          C: "Al menos el 92,5 % de solicitudes por móvil",
          D: "Hasta el 7,5 % del inventario fuera de servicio"
        } },
      { id: "C2", clase: "Clase 6 · Fuentes",
        situacion: "De los 12 incidentes, 9 muestran dos confirmaciones para la misma cámara en horarios superpuestos. Los otros 3 no tienen historial.",
        pregunta: "¿Qué informar?",
        opciones: {
          A: "Los 12 se deben a simultaneidad",
          B: "Los tres restantes son fallas de inventario",
          C: "Hay nueve superposiciones documentadas y tres casos que requieren reconstrucción",
          D: "El 75 % de las 80 reservas se superpone"
        } },
      { id: "C3", clase: "Clases 9 y 13 · Regla y criterio de aceptación",
        situacion: "Se acuerda que el fin de un préstamo puede coincidir con el inicio del siguiente. La cámara K está reservada de 10 a 12.",
        pregunta: "¿Qué par de pruebas distingue el límite de una superposición real para K?",
        opciones: {
          A: "Rechazar 11 a 13 y aceptar 12 a 13",
          B: "Aceptar 11 a 13 y aceptar 12 a 13",
          C: "Rechazar 11 a 13 y rechazar 12 a 13",
          D: "Aceptar 12 a 13 y aceptar 13 a 14"
        } },
      { id: "C4", clase: "Clases 5 y 12 · Implementación",
        situacion: "El prototipo consulta disponibilidad y después guarda. Dos terminales consultan K libre para la misma franja antes de que alguna guarde. Ambas reciben confirmación.",
        pregunta: "¿Qué debe exigir la prueba de corrección con dos solicitudes válidas y una sola cámara disponible?",
        opciones: {
          A: "Que ambas consultas devuelvan libre",
          B: "Que cada terminal reciba respuesta en dos segundos",
          C: "Que el listado muestre solo la última confirmación",
          D: "Que solo una quede confirmada y la otra reciba aviso de conflicto"
        } },
      { id: "C5", clase: "Clases 11 y 13 · Escenario de excepción",
        situacion: "En el piloto, una cámara confirmada pasa a mantenimiento. El acta exige conservar la reserva pendiente de reasignación y avisar al estudiante.",
        pregunta: "¿Qué resultado valida esa excepción?",
        opciones: {
          A: "Cancelar y avisar",
          B: "Bloquear la cámara, mantener la reserva pendiente y registrar el aviso enviado",
          C: "Mantener la cámara asignada hasta hallar reemplazo",
          D: "Crear otra reserva y borrar la original"
        } },
      { id: "C6", clase: "Clase 14 · Gestión de cambios",
        situacion: "La línea base v1 permite préstamos consecutivos. Ahora se proponen 15 minutos de revisión entre préstamos. Hay reservas futuras consecutivas.",
        pregunta: "¿Qué decisión corresponde antes de publicar v2?",
        opciones: {
          A: "Aplicar el margen a todas y cancelar las incompatibles",
          B: "Editar solo el texto de ayuda",
          C: "Identificar reglas, reservas y pruebas afectadas, acordar la transición y someter el cambio a aprobación",
          D: "Mantener la prueba de aceptación inmediata y modificar solo el calendario"
        } }
    ]
  }
};
