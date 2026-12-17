/* Pregunta final · Inventario del TP por temas
   Datos para el alumno. La corrección se hace con la clave docente. */
window.PREGUNTA = {
  id: "ir-inventario-tp",
  titulo: "Inventario del TP por temas",
  subtitulo: "Pregunta final · Ingeniería de Requerimientos 2026",
  meta: { profesor: "Alejandro Sartorio", curso: "T1-23-21", asignatura: "Ingeniería de Requerimientos" },
  puntaje_total: 10,
  consigna: "Reuní los artefactos que entregó tu equipo y ordenalos por tema. Para cada uno indicá qué es " +
    "(nombre, ID o sección, y la versión o fecha que figure en la entrega) y qué decisión permitió tomar. " +
    "Si algún artefacto falta, marcalo como faltante y explicá qué riesgo deja abierto.",
  ayuda: "Usá evidencia real de tu entrega: si un artefacto no está, escribí «falta» y explicá el riesgo. " +
    "No alcanza con nombrarlos: hay que decir para qué sirvió cada uno.",
  temas: [
    { id: "T1", tema: "Problema, objetivo y frontera",
      pista: "Qué problema se resolvía, cómo se medía y qué quedaba afuera del proyecto." },
    { id: "T2", tema: "Interesados y elicitación",
      pista: "Quiénes decidían y quiénes se veían afectados, y con qué técnicas obtuvieron la información." },
    { id: "T3", tema: "Alcance y casos de uso",
      pista: "Qué entraba en la entrega y cómo se describieron los recorridos del usuario." },
    { id: "T4", tema: "RF y RNF con criterio de aceptación",
      pista: "Los requisitos funcionales con su criterio observable y los no funcionales con medida, umbral y condiciones." },
    { id: "T5", tema: "Léxico del dominio (LEL)",
      pista: "Los términos del dominio con su noción e impacto, y los sinónimos del problema." },
    { id: "T6", tema: "Verificación, validación y trazabilidad",
      pista: "Cómo comprobaron que el requisito estaba bien escrito y que era el correcto, y cómo enlazaron requisito con origen y con prueba." },
    { id: "T7", tema: "Priorización y gestión de cambios",
      pista: "Cómo decidieron qué entraba primero y qué hicieron cuando cambió algo." }
  ],
  rubrica: [
    { criterio: "Cobertura de temas", puntos: 7, detalle: "1 punto por cada tema cubierto con artefactos reales de la entrega (0,5 si es parcial)" },
    { criterio: "Calidad de las decisiones", puntos: 3, detalle: "3 puntos si explica para qué sirvió cada artefacto y qué cambió en el proyecto; 1,5 si es genérico" }
  ]
};
