/* ============================================================
   GENERADO AUTOMÁTICAMENTE por build.js — NO EDITAR A MANO.
   Fuente: banco/preguntas.json + banco/desarrollos.json + examenes/final2026.json
   Este archivo NO contiene la clave de respuestas ni el baremo docente.
   ============================================================ */

const EXAM = {
  "examenId": "final2026",
  "titulo": "Final de Ingeniería de Requerimientos 2026",
  "meta": {
    "institucion": "FACULTAD Tecnología Informática",
    "carrera": "Ingeniería en Sistemas Informáticos",
    "asignatura": "Ingeniería de Requerimientos",
    "examen": "Examen Final · Mesa 1",
    "profesor": "Alejandro Sartorio",
    "sede": "Rosario",
    "sitio": "https://teo-req-uai.netlify.app/"
  },
  "config": {
    "fecha": "____ / ____ / 2026",
    "duracion_min": 120,
    "puntaje_aprobacion": 6,
    "modo": "cerrada",
    "referencias": {
      "mostrar": true,
      "enlazar_al_entregar": true
    },
    "politica_ia": ""
  },
  "consigna": "Resolvé las 20 preguntas de opción múltiple. Marcá una sola respuesta por pregunta y usá los datos del caso correspondiente. Respondé las cinco consignas de desarrollo en forma individual, con evidencia del TP que entregó tu equipo. Identificá cada artefacto con su ID o nombre de sección y la versión o fecha que figure en la entrega. Si el artefacto falta, indicá el faltante y distinguí tu propuesta nueva de la evidencia disponible. Usá referencias internas y anonimización para evitar copiar datos personales.",
  "parteBIntro": "",
  "casos": [
    {
      "id": "C1",
      "titulo": "Caso 1 · Becas de transporte",
      "texto": "La secretaría quiere reducir de 6 a 3 días hábiles la espera mediana de una decisión de beca. Tesorería paga en un sistema externo y el proyecto abarca desde la recepción hasta la notificación de la decisión. La directora propuso un portal. Postulantes con conectividad intermitente hoy dependen de que un operador conserve documentación parcial. El plazo de apertura es fijo y aún se discuten las excepciones."
    },
    {
      "id": "C2",
      "titulo": "Caso 2 · Retiros de biblioteca",
      "texto": "Se reservan ejemplares hasta las 18:00 del día hábil siguiente. La biblioteca abre de lunes a viernes, sin feriados en la semana examinada. Para retirar, se registra la llegada en un kiosco. Un retiro queda habilitado si la llegada se registra antes de las 18:00 del día de vencimiento; el mostrador puede atender más tarde a quien ya registró su llegada. El viernes a las 16:00 se crea R17. Se acordó que la confirmación en pantalla del kiosco debe responder con p95 ≤ 2 s bajo 40 solicitudes por minuto durante 30 minutos."
    },
    {
      "id": "C3",
      "titulo": "Caso 3 · Despacho de almacén",
      "texto": "Ventas dice “liberar un pedido” cuando autoriza comercialmente su preparación. Depósito usa “liberar un pedido” al entregar físicamente el bulto al transportista. En este proceso la autorización permite armar el bulto; el despacho exige un comprobante firmado. Una interfaz existente solo conserva un campo binario llamado `liberado`."
    },
    {
      "id": "C4",
      "titulo": "Caso 4 · Turnos en un laboratorio",
      "texto": "El portal ofrece reprogramar turnos. Un paciente puede hacerlo hasta 24 horas antes del turno original, inclusive. El original queda activo hasta que se confirma el nuevo. Dos pacientes pueden intentar tomar el mismo horario: se confirma únicamente la primera reserva aceptada por el sistema. M7 es una reprogramación pedida exactamente 24 horas antes."
    },
    {
      "id": "C5",
      "titulo": "Caso 5 · Reposición en una distribuidora",
      "texto": "El TP de un equipo tiene una línea base aprobada: N-02 evitar quiebres en dos sucursales; RF-07 emitir una sugerencia cuando las existencias queden por debajo del mínimo configurado; CA-07 probar con mínimo 10 y existencias 9 y 10; CU-03 revisar sugerencia; AV-02 evidencia de validación con responsables de stock. Compras solicita agregar envío automático al proveedor. La capacidad del próximo incremento es 6 puntos. Alertas requieren 4; registro auditable, obligatorio para liberar alertas, 2; envío automático, 4."
    }
  ],
  "preguntas": [
    {
      "n": 1,
      "id": "A01",
      "caso": "C1",
      "microcaso": false,
      "tema": "Objetivo de negocio y frontera",
      "clases": "2 y 5",
      "referencia": [
        {
          "texto": "Clase 2: mapa de actores; Clase 5: perspectivas",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Qué recorte inicial permite evaluar el objetivo y respeta la frontera acordada?",
      "opciones": {
        "A": "Medir el tiempo de carga en el portal y dejar la notificación en el proceso manual actual.",
        "B": "Medir de recepción a notificación y dejar la ejecución del pago en el sistema externo.",
        "C": "Medir de recepción a pago y sumar la ejecución del pago al primer incremento.",
        "D": "Medir de revisión a notificación y dejar el tiempo previo a revisión fuera del indicador."
      }
    },
    {
      "n": 2,
      "id": "A02",
      "caso": "C1",
      "microcaso": false,
      "tema": "Elicitación y fuentes",
      "clases": "2 y 6",
      "referencia": [
        {
          "texto": "Clase 6: preguntas 3 y 8",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Cómo averiguar si la digitalización mantendría el acceso de quienes hoy presentan documentación por partes?",
      "opciones": {
        "A": "Entrevistar a operadores y encuestar únicamente a quienes completaron el trámite.",
        "B": "Revisar expedientes cerrados y estimar el abandono a partir de sus fechas.",
        "C": "Probar un formulario con operadores y pedir a dirección que confirme la regla de acceso.",
        "D": "Observar recepciones y entrevistar a postulantes que completaron y que abandonaron."
      }
    },
    {
      "n": 3,
      "id": "A03",
      "caso": "C1",
      "microcaso": false,
      "tema": "Ciclo de vida y alcance",
      "clases": "3",
      "referencia": [
        {
          "texto": "Clase 3: preguntas 1 a 4",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "Con dos sprints de duración fija y una proyección de capacidad limitada, ¿qué decisión refleja un enfoque adaptativo de alcance variable?",
      "opciones": {
        "A": "Entregar primero recepción parcial y notificación, revisar el incremento con usuarios y reordenar las excepciones del backlog.",
        "B": "Mantener el conjunto completo de excepciones y extender el segundo sprint según avance.",
        "C": "Fijar todos los requisitos discutidos como alcance del primer incremento y ajustar el calendario de entrega.",
        "D": "Entregar el flujo que consuma menos esfuerzo y validar su utilidad cuando se cierren todas las excepciones."
      }
    },
    {
      "n": 4,
      "id": "A04",
      "caso": "C1",
      "microcaso": false,
      "tema": "Comunicación y lenguaje compartido",
      "clases": "2 y 10",
      "referencia": [
        {
          "texto": "Clase 2: pregunta 7; Clase 10: preguntas 4 y 8",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "La oficina remota usa “pendiente” tanto para “falta documentación” como para “espera revisión”. ¿Qué acción reduce el riesgo de que QA pruebe el estado equivocado?",
      "opciones": {
        "A": "Usar un solo estado en la SRS y describir la diferencia en el manual del operador.",
        "B": "Elegir la definición de la oficina que recibe más solicitudes y aplicarla en el backlog.",
        "C": "Acordar dos términos con ambas oficinas, validar ejemplos de transición y actualizar los criterios de aceptación.",
        "D": "Mantener los términos locales como sinónimos y verificar que la interfaz muestre la misma etiqueta."
      }
    },
    {
      "n": 5,
      "id": "A05",
      "caso": "C2",
      "microcaso": false,
      "tema": "RF y atributos de calidad",
      "clases": "5 y 8",
      "referencia": [
        {
          "texto": "Clase 5: pregunta 7; Clase 8: devolución sobre RF y RNF",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Cuál es el par de requisito funcional (RF) y no funcional (RNF) que conserva el acuerdo?",
      "opciones": {
        "A": "RF: habilitar el retiro si se registra la llegada antes del vencimiento. RNF: mostrar la confirmación con p95 ≤ 2 s a 40 solicitudes/min durante 30 min.",
        "B": "RF: impedir el retiro si la atención comienza después del vencimiento. RNF: mostrar la confirmación con p95 ≤ 2 s a 40 solicitudes/min durante 30 min.",
        "C": "RF: habilitar el retiro al registrar la llegada antes del vencimiento. RNF: guardar cada llegada con fecha y hora.",
        "D": "RF: confirmar en pantalla el registro. RNF: mantener el promedio de confirmación ≤ 2 s bajo la carga acordada."
      }
    },
    {
      "n": 6,
      "id": "A06",
      "caso": "C2",
      "microcaso": false,
      "tema": "Pruebas de aceptación",
      "clases": "3 y 9",
      "referencia": [
        {
          "texto": "Clase 3: pregunta 5; Clase 9: pregunta 6",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Qué par de observaciones detecta una implementación que compara la hora de atención con la hora límite o acepta indebidamente el instante exacto del vencimiento? Ejecutá los casos por separado con reservas equivalentes a R17.",
      "opciones": {
        "A": "Lunes 17:59, atendido 17:59, habilitado. Lunes 18:01, atendido 18:03, rechazado.",
        "B": "Lunes 17:59, atendido 18:05, habilitado. Lunes 18:00, atendido 18:05, habilitado.",
        "C": "Lunes 17:59, atendido 18:05, habilitado. Lunes 18:00, atendido 18:05, rechazado.",
        "D": "Sábado 17:59, atendido 18:05, habilitado. Lunes 18:00, atendido 18:05, rechazado."
      }
    },
    {
      "n": 7,
      "id": "A07",
      "caso": "C2",
      "microcaso": true,
      "tema": "Estructura de la SRS",
      "clases": "9",
      "referencia": [
        {
          "texto": "Clase 9: índice IEEE/ANSI 830, secciones 1 y 2",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "La SRS de un préstamo de proyectores incorpora tres entradas: «Folio: identificador único del préstamo»; «la aplicación de préstamos consulta inventario externo, según el diagrama de contexto»; «el estudiante puede consultar disponibilidad», como resumen de capacidad. ¿Dónde van, en ese orden?",
      "opciones": {
        "A": "2.3 Características de usuarios; 2.2 Funciones; 1.3 Definiciones.",
        "B": "1.3 Definiciones; 2.1 Perspectiva; 2.2 Funciones del producto.",
        "C": "1.2 Alcance; 2.5 Supuestos y dependencias; 2.3 Características de usuarios.",
        "D": "2.2 Funciones; 1.3 Definiciones; 2.1 Perspectiva."
      }
    },
    {
      "n": 8,
      "id": "A08",
      "caso": "C2",
      "microcaso": false,
      "tema": "Verificación y validación",
      "clases": "3 y 12",
      "referencia": [
        {
          "texto": "Clase 12: preguntas 1 y 2",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "Con la carga y duración pactadas, una corrida da media 1,5 s, p95 2,3 s y máximo 2,9 s. Una bibliotecaria confirma con un prototipo que el flujo le sirve. ¿Qué conclusión corresponde?",
      "opciones": {
        "A": "Cumple el RNF y el prototipo valida toda la SRS.",
        "B": "Cumple el RNF; falta validar si la bibliotecaria opera al ritmo de la prueba de carga.",
        "C": "Incumple el RNF y por eso el flujo también queda invalidado.",
        "D": "Incumple el RNF y hay evidencia favorable de validación para el flujo observado."
      }
    },
    {
      "n": 9,
      "id": "A09",
      "caso": "C3",
      "microcaso": false,
      "tema": "Noción e impacto en el LEL",
      "clases": "11",
      "referencia": [
        {
          "texto": "Clase 11: preguntas 2, 3 y 6",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Cuál es una entrada de Léxico Extendido del Lenguaje (LEL) que representa el sentido de Ventas?",
      "opciones": {
        "A": "Autorizar pedido. Noción: confirmación firmada de entrega del bulto. Impacto: Ventas habilita la preparación.",
        "B": "Liberar pedido. Noción: poner el campo `liberado` en verdadero. Impacto: la pantalla muestra una marca.",
        "C": "Autorizar pedido. Noción: decisión comercial sobre el pedido. Impacto: la autorización habilita a Depósito a preparar el bulto.",
        "D": "Autorizar pedido. Noción: decisión de Depósito sobre el envío. Impacto: Ventas incorpora el comprobante de transporte."
      }
    },
    {
      "n": 10,
      "id": "A10",
      "caso": "C3",
      "microcaso": true,
      "tema": "Modelo W–R–S–P–M",
      "clases": "5",
      "referencia": [
        {
          "texto": "Clase 5: pregunta 5",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "La comuna necesita que solo residentes vigentes cobren un descuento. La especificación consulta un padrón publicado cada noche. El programa lo consulta correctamente. El área informa que las bajas llegan con 72 horas de demora. ¿Qué explica que R pueda fallar aunque P cumpla S?",
      "opciones": {
        "A": "El supuesto de W sobre la actualidad del padrón no sostiene la garantía de R con esa S.",
        "B": "R pasó a ser una función interna del sistema.",
        "C": "La consulta correcta prueba automáticamente el efecto esperado.",
        "D": "Falló M por consultar el padrón cada noche."
      }
    },
    {
      "n": 11,
      "id": "A11",
      "caso": "C3",
      "microcaso": false,
      "tema": "Principios de escritura del LEL",
      "clases": "10 y 11",
      "referencia": [
        {
          "texto": "Clase 11: pautas de redacción del LEL",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "¿Qué reformulación aplica circularidad y vocabulario mínimo al impacto “una vez expedito, se habilita su acondicionamiento”? En el LEL ya figuran “Autorizar pedido”, “Depósito” y “Preparar bulto”.",
      "opciones": {
        "A": "Al despachar el bulto, Depósito prepara el bulto.",
        "B": "Tras la decisión tácita de expedición, se acondiciona lo correspondiente.",
        "C": "Cuando el pedido se libera, se habilita el acondicionamiento.",
        "D": "Al autorizar el pedido, Depósito puede preparar el bulto."
      }
    },
    {
      "n": 12,
      "id": "A12",
      "caso": "C3",
      "microcaso": true,
      "tema": "Validación del modelo",
      "clases": "12",
      "referencia": [
        {
          "texto": "Clase 12: preguntas 5, 7 y 8",
          "url": "https://teo-req-uai.netlify.app/"
        }
      ],
      "texto": "El modelo de acreditación exige impresora láser para todo ingreso. Los operadores muestran ingresos ordinarios con credencial digital y casos de contingencia con ticket. ¿Qué intervención valida mejor el alcance de esa obligación?",
      "opciones": {
        "A": "Probar una impresora láser con todos los formatos.",
        "B": "Recorrer ambos casos con operadores usando un prototipo y revisar si el soporte físico corresponde solo a contingencias.",
        "C": "Verificar que el texto diga «láser» en todos los documentos.",
        "D": "Aumentar el número de impresoras para cubrir ambos circuitos."
      }
    }
  ],
  "desarrollos": [
    {
      "id": "B01",
      "titulo": "B01 · Alcance, actores y elicitación",
      "tema": "Alcance, actores y elicitación",
      "clases": "2, 4 y 6",
      "referencia": [
        {
          "texto": "Clases 2, 4 y 6: actores, dominios y técnicas; TP etapas 1 a 3",
          "url": "https://teo-req-uai.netlify.app/"
        },
        {
          "texto": "TP Integrador",
          "url": "https://teo-req-uai.netlify.app/tp-integrador.html"
        }
      ],
      "consigna": "Citá el problema y una fuente de tu TP. Identificá un actor con poder de decisión y otro que soporte el impacto de una regla discutida. Señalá una tarea que quede de cada lado de la frontera. Formulá una hipótesis sobre el problema y proponé dos técnicas complementarias de elicitación, indicando con quién o con qué fuentes las aplicarías y qué hallazgo te haría modificar el alcance."
    },
    {
      "id": "B02",
      "titulo": "B02 · Lenguaje, requisitos y calidad",
      "tema": "Lenguaje, requisitos y calidad",
      "clases": "5, 9 y 11",
      "referencia": [
        {
          "texto": "Clases 5, 9 y 11: WRSPM, verificabilidad y LEL; TP etapas 4 a 6",
          "url": "https://teo-req-uai.netlify.app/"
        },
        {
          "texto": "TP Integrador",
          "url": "https://teo-req-uai.netlify.app/tp-integrador.html"
        }
      ],
      "consigna": "Elegí un término de tu dominio cuya interpretación cambie una decisión. Citá un ejemplo de uso y escribí una entrada LEL con noción e impacto usando otros términos de tu léxico cuando corresponda. Derivá un RF y un RNF ligados al problema. Indicá un supuesto sobre el entorno que haga viable uno de ellos y cómo lo comprobarías. Escribí para el RF un criterio con condición y resultado observables y, para el RNF, una medida, un umbral justificado y las condiciones de medición."
    },
    {
      "id": "B03",
      "titulo": "B03 · Historia, escenario y caso de uso",
      "tema": "Historias, escenarios y casos de uso",
      "clases": "13",
      "referencia": [
        {
          "texto": "Clase 13: plantillas y relaciones; TP etapa 7",
          "url": "https://teo-req-uai.netlify.app/"
        },
        {
          "texto": "TP Integrador",
          "url": "https://teo-req-uai.netlify.app/tp-integrador.html"
        }
      ],
      "consigna": "Tomá un RF del TP y citá la evidencia que lo justifica. Escribí una historia con rol, capacidad y valor, y un escenario concreto con contexto, actores, recursos y episodios. Derivá un caso de uso del mismo objetivo con flujo principal y una excepción plausible. Especificá la condición que dispara la excepción, el estado final y una prueba de aceptación que distinguiría ambas salidas."
    }
  ],
  "puntaje": {
    "parteA_total": 6,
    "parteA_por_acierto": 0.5,
    "parteB_total": 3.6,
    "parteB_por_consigna": 1.2
  }
};

if (typeof module !== "undefined") { module.exports = EXAM; }
