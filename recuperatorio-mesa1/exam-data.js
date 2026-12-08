/* ============================================================
   GENERADO AUTOMÁTICAMENTE por build.js — NO EDITAR A MANO.
   Fuente: banco/preguntas.json + examenes/mesa1.json
   Este archivo NO contiene la clave de respuestas.
   ============================================================ */

const EXAM = {
  "examenId": "mesa1",
  "titulo": "Examen Final · Mesa 1",
  "meta": {
    "institucion": "FACULTAD Tecnología Informática",
    "carrera": "Ingeniería en Sistemas Informáticos",
    "asignatura": "Ingeniería de Requerimientos",
    "examen": "Examen Final · Mesa 1",
    "curso": "T1-23-21",
    "profesor": "Alejandro Sartorio",
    "sede": "Rosario",
    "localizacion": "Rosario",
    "turno": "TM",
    "fecha": "____ / ____ / 2026",
    "tiempo": "Según cronograma",
    "modalidad": "Escrito y coloquio individual"
  },
  "resultados": [
    {
      "id": "RA1",
      "texto": "Obtiene conocimiento de un dominio para definir los requerimientos del software, utilizando técnicas de obtención, análisis y validación."
    },
    {
      "id": "RA2",
      "texto": "Elicita requerimientos funcionales y no funcionales para desarrollar un sistema de información, utilizando buenas prácticas establecidas."
    },
    {
      "id": "RA3",
      "texto": "Especifica las reglas de negocio aplicando el estándar IEEE para garantizar la usabilidad de los sistemas de software, utilizando el Léxico Extendido del Lenguaje (LEL), casos de uso e historias de usuario."
    }
  ],
  "unidades": "Modelos de proceso, elicitación e interesados, especificación y calidad de requerimientos, trazabilidad y gestión de cambios.",
  "consigna": "Resolvé las 20 preguntas de forma individual. Marcá una sola opción por pregunta. El coloquio con el profesor forma parte del examen.",
  "preguntas": [
    {
      "n": 1,
      "id": "IR-001",
      "tema": "Naturaleza del software",
      "texto": "¿Cuál descripción explica mejor por qué el software es más que un programa ejecutable?",
      "opciones": {
        "A": "Incluye programas, datos, documentación y conocimiento del dominio.",
        "B": "Es el conjunto de pantallas con el que interactúa el usuario.",
        "C": "Es el código fuente que se entrega para compilar.",
        "D": "Incluye sólo funciones visibles y pruebas automatizadas."
      }
    },
    {
      "n": 2,
      "id": "IR-002",
      "tema": "Definición de requisito",
      "texto": "Según la definición de requisito trabajada en clase, ¿qué conjunto reúne sus tres sentidos?",
      "opciones": {
        "A": "Condición necesaria, capacidad requerida y representación documentada.",
        "B": "Necesidad del usuario, diseño técnico y código.",
        "C": "Historia de usuario, caso de uso y prototipo.",
        "D": "Objetivo comercial, presupuesto y cronograma."
      }
    },
    {
      "n": 3,
      "id": "IR-003",
      "tema": "Dificultad esencial vs. accidental",
      "texto": "¿Qué diferencia una dificultad esencial de una accidental en el desarrollo de software?",
      "opciones": {
        "A": "La esencial se corrige con mejores herramientas; la accidental, con análisis.",
        "B": "La esencial proviene del problema; la accidental, de los medios usados para resolverlo.",
        "C": "La esencial aparece sólo en sistemas críticos; la accidental, en los demás.",
        "D": "La esencial corresponde al código; la accidental, a los interesados."
      }
    },
    {
      "n": 4,
      "id": "IR-004",
      "tema": "Interesados (stakeholders)",
      "texto": "Al identificar stakeholders de un sistema hospitalario, ¿qué información resulta más útil?",
      "opciones": {
        "A": "Una lista de nombres y cargos ordenada por jerarquía.",
        "B": "El organigrama formal y la antigüedad de cada persona.",
        "C": "Sus intereses, decisiones, conocimiento y relación con el sistema.",
        "D": "Un inventario de usuarios que accederán a la interfaz."
      }
    },
    {
      "n": 5,
      "id": "IR-005",
      "tema": "Gap semántico",
      "texto": "¿Qué práctica ayuda a reducir el gap semántico entre usuarios y equipo de desarrollo?",
      "opciones": {
        "A": "Concentrar la comunicación en un único documento final.",
        "B": "Evitar ejemplos para no condicionar la solución.",
        "C": "Acordar términos y validar escenarios con los interesados.",
        "D": "Reemplazar vocabulario clínico por términos técnicos."
      }
    },
    {
      "n": 6,
      "id": "IR-006",
      "tema": "Ciclo de vida como aprendizaje",
      "texto": "¿Por qué un ciclo de vida puede verse como una estrategia de aprendizaje?",
      "opciones": {
        "A": "Ordena investigación, decisiones, construcción y validación para corregir lo entendido.",
        "B": "Define sólo la secuencia de entregas sin considerar evidencia del usuario.",
        "C": "Traslada el análisis de requisitos a la etapa final del proyecto.",
        "D": "Fija desde el inicio todos los requisitos y evita revisiones posteriores."
      }
    },
    {
      "n": 7,
      "id": "IR-007",
      "tema": "Giro copernicano ágil",
      "texto": "En el giro copernicano ágil, ¿qué suele cambiar frente a un enfoque predictivo?",
      "opciones": {
        "A": "Se fija el diseño completo y se ajusta la cantidad de usuarios previstos.",
        "B": "Se fija el alcance y se eliminan las restricciones de costo del proyecto.",
        "C": "Se fija capacidad y tiempo; el alcance se ajusta según valor y aprendizaje.",
        "D": "Se fija la documentación final y se reduce la validación con interesados."
      }
    },
    {
      "n": 8,
      "id": "IR-008",
      "tema": "Modelo en V",
      "texto": "¿Qué relación caracteriza al modelo en V?",
      "opciones": {
        "A": "Cada requisito funcional se valida sólo al final del desarrollo.",
        "B": "Cada nivel de especificación prepara una comprobación correspondiente.",
        "C": "Cada iteración exige una nueva arquitectura del sistema.",
        "D": "Cada actividad de diseño sustituye una prueba prevista."
      }
    },
    {
      "n": 9,
      "id": "IR-009",
      "tema": "Modelo de Loucopoulos",
      "texto": "En el modelo de Loucopoulos, ¿cómo se relacionan elicitación, especificación y validación?",
      "opciones": {
        "A": "Funcionan como entregas cerradas sin retorno entre sí.",
        "B": "Se ejecutan únicamente después de construir el software.",
        "C": "Intercambian conocimiento, modelos y feedback de manera iterativa.",
        "D": "Son nombres distintos para una sola actividad de entrevistas."
      }
    },
    {
      "n": 10,
      "id": "IR-010",
      "tema": "Trazabilidad",
      "texto": "Si cambia una norma de privacidad, ¿para qué sirve la trazabilidad hacia adelante?",
      "opciones": {
        "A": "Para localizar diseño, código y pruebas afectados por el cambio.",
        "B": "Para reemplazar la validación de los requisitos modificados.",
        "C": "Para identificar quién redactó por primera vez la norma.",
        "D": "Para reconstruir la necesidad original de un requisito."
      }
    },
    {
      "n": 11,
      "id": "IR-011",
      "tema": "Necesidad, deseo y expectativa",
      "texto": "¿Cuál opción distingue mejor necesidad, deseo y expectativa?",
      "opciones": {
        "A": "Necesidad: requisito aprobado; deseo: defecto; expectativa: tarea de implementación.",
        "B": "Necesidad: dato medible; deseo: prueba; expectativa: diagrama del sistema.",
        "C": "Necesidad: problema a resolver; deseo: solución preferida; expectativa: resultado supuesto.",
        "D": "Necesidad: interfaz elegida; deseo: regla obligatoria; expectativa: norma vigente."
      }
    },
    {
      "n": 12,
      "id": "IR-012",
      "tema": "Modelo W, R, S, P y M",
      "texto": "En el modelo W, R, S, P y M, ¿qué expresa S?",
      "opciones": {
        "A": "La política de seguridad impuesta por la organización.",
        "B": "El procedimiento manual que reemplaza al software.",
        "C": "La especificación del comportamiento requerido al software.",
        "D": "El conjunto de situaciones del dominio que deben cambiar."
      }
    },
    {
      "n": 13,
      "id": "IR-013",
      "tema": "Requerimientos no funcionales verificables",
      "texto": "¿Cuál requisito no funcional está expresado de forma verificable?",
      "opciones": {
        "A": "El sistema debe ser rápido para todos los pacientes durante las horas de atención.",
        "B": "El servicio debe tener muy buena disponibilidad durante los días hábiles del mes.",
        "C": "La interfaz debe ser fácil de aprender para todos los usuarios de la clínica.",
        "D": "El 95 % de las búsquedas de turnos debe responder en menos de 2 segundos."
      }
    },
    {
      "n": 14,
      "id": "IR-014",
      "tema": "Producto de la elicitación",
      "texto": "¿Cuál es el producto inmediato de la elicitación?",
      "opciones": {
        "A": "Conocimiento obtenido sobre necesidades, reglas, contexto y conflictos.",
        "B": "Una arquitectura completa aceptada por todos los interesados.",
        "C": "Una lista definitiva e inmutable de requisitos del sistema.",
        "D": "Un conjunto de pruebas de aceptación ya ejecutadas."
      }
    },
    {
      "n": 15,
      "id": "IR-015",
      "tema": "Técnicas de elicitación",
      "texto": "¿Cuándo conviene una entrevista abierta?",
      "opciones": {
        "A": "Cuando ya se conocen todas las respuestas del dominio y sólo falta confirmarlas.",
        "B": "Cuando el tiempo impide formular preguntas de seguimiento.",
        "C": "Cuando se busca explorar un dominio poco conocido y descubrir temas nuevos.",
        "D": "Cuando se necesita comparar respuestas idénticas entre muchas personas de distintas áreas."
      }
    },
    {
      "n": 16,
      "id": "IR-016",
      "tema": "Brainstorming",
      "texto": "En una sesión de brainstorming, ¿qué regla favorece la generación inicial de ideas?",
      "opciones": {
        "A": "Permitir sólo intervenciones de responsables del proyecto.",
        "B": "Diferir la crítica y registrar propuestas antes de evaluarlas.",
        "C": "Descartar de inmediato las ideas técnicamente difíciles.",
        "D": "Cerrar la sesión al encontrar la primera solución viable."
      }
    },
    {
      "n": 17,
      "id": "IR-017",
      "tema": "SRS",
      "texto": "¿Cuál es la finalidad principal de una SRS?",
      "opciones": {
        "A": "Sustituir toda conversación posterior entre clientes y desarrolladores del sistema.",
        "B": "Describir exclusivamente componentes internos y tecnologías elegidas para la implementación.",
        "C": "Registrar sólo funciones de pantalla y nombres de datos usados por el programa.",
        "D": "Dejar una base acordada y revisable de lo que el software debe satisfacer."
      }
    },
    {
      "n": 18,
      "id": "IR-018",
      "tema": "IEEE/ANSI 830-1993",
      "texto": "Según el índice IEEE/ANSI 830-1993 visto en clase, ¿dónde se ubican las funciones generales del producto?",
      "opciones": {
        "A": "En 1.5 Overview de la SRS.",
        "B": "En 3 Requerimientos específicos del software.",
        "C": "En 2.2 Funciones del producto.",
        "D": "En 1.4 Referencias de la SRS."
      }
    },
    {
      "n": 19,
      "id": "IR-019",
      "tema": "Calidad: corrección y completitud",
      "texto": "¿Qué diferencia corrección de completitud en una SRS?",
      "opciones": {
        "A": "Corrección depende del formato de página; completitud, del orden alfabético.",
        "B": "Corrección refiere a necesidades reales; completitud, a ausencia de omisiones relevantes.",
        "C": "Corrección exige un diseño técnico detallado; completitud, el código ya terminado.",
        "D": "Corrección mide la extensión del documento; completitud mide su legibilidad."
      }
    },
    {
      "n": 20,
      "id": "IR-020",
      "tema": "Calidad: no ambigüedad",
      "texto": "¿Cuándo puede considerarse no ambiguo un requisito?",
      "opciones": {
        "A": "Cuando cada lector elige la interpretación que le resulta útil.",
        "B": "Cuando emplea suficientes términos técnicos, aunque no estén definidos.",
        "C": "Cuando las personas relevantes le atribuyen una misma interpretación.",
        "D": "Cuando evita toda mención al dominio del problema."
      }
    }
  ],
  "coloquio": {
    "intro": "El profesor seleccionará una respuesta de tu examen escrito. Explicá el concepto con tus palabras, justificá la opción que marcaste y explicá por qué descartarías una de las otras opciones.",
    "casoTitulo": "Caso para el coloquio",
    "caso": "Una clínica quiere habilitar la reserva de turnos en línea. Recepción pide conservar el control de algunas agendas. Los pacientes piden que la búsqueda sea rápida. La clínica también debe actualizar su política de privacidad.",
    "consignas": [
      {
        "n": 1,
        "texto": "Identificá dos interesados, indicá qué información necesitás de cada uno y justificá una técnica para obtenerla."
      },
      {
        "n": 2,
        "texto": "Formulá un requerimiento funcional y uno no funcional. Explicá cómo comprobarías el no funcional e indicá qué datos del caso asumiste."
      },
      {
        "n": 3,
        "texto": "Planteá una regla de negocio sobre la disponibilidad de turnos. Si cambia la política de privacidad, explicá cómo usarías la trazabilidad para decidir qué requerimientos, componentes y pruebas revisar."
      }
    ],
    "criterios": [
      "Precisión conceptual",
      "Fundamentación de las respuestas",
      "Pertinencia de la técnica de elicitación",
      "Verificabilidad de los requerimientos",
      "Coherencia del análisis de impacto"
    ]
  }
};

if (typeof module !== "undefined") { module.exports = EXAM; }
