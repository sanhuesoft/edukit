import type { StepId } from "./types";

export interface StepGuideContent {
  summary: string;
  whatToDo: string[];
  considerations: string[];
  tip?: string;
}

export const STEP_GUIDES: Record<StepId, StepGuideContent> = {
  jornada: {
    summary:
      "Define las jornadas del colegio con sus bloques pedagógicos, recreos y horario de almuerzo.",
    whatToDo: [
      "Crea una o más jornadas según los niveles del establecimiento (por ejemplo, una jornada general o jornadas separadas para Básica y Media).",
      "Configura la hora de inicio, la duración de cada bloque pedagógico (estándar MINEDUC: 45 minutos) y cuántos bloques tiene cada día de lunes a viernes.",
      "Agrega los recreos y el bloque de almuerzo indicando después de qué bloque ocurren y su duración, luego guarda para regenerar la grilla.",
    ],
    considerations: [
      "Puedes configurar días más cortos (por ejemplo, viernes con menos bloques) ajustando la cantidad por día.",
      "Al guardar, los pares de bloques consecutivos se agrupan automáticamente respetando los recreos y el almuerzo.",
      "Si modificas la cantidad de bloques después de armar el Plan de estudios, verifica que la jornada siga cubriendo la carga semanal de cada curso.",
    ],
    tip: "Revisa la vista previa del día lunes a la derecha para comprobar que las horas de entrada, recreos y salida coincidan con tu timbre real.",
  },
  cursos: {
    summary:
      "Registra todos los cursos del establecimiento con su nivel, jornada asignada y matrícula.",
    whatToDo: [
      "Agrega cada curso con su nombre, código corto, nivel educativo y la jornada horaria que le corresponde.",
      "Indica la matrícula estimada de estudiantes para que el generador valide la capacidad de las salas.",
      "Activa la opción de accesibilidad (planta baja) en cursos de 1°–2° Básico o con estudiantes con movilidad reducida.",
    ],
    considerations: [
      "Cada curso hereda el límite máximo de bloques semanales desde la jornada que le asignes.",
      "Si marcas «Requiere planta baja», el generador priorizará salas ubicadas en el piso 1.",
      "En el siguiente paso (Salas) podrás crear automáticamente una sala fija para cada curso en un solo clic.",
    ],
    tip: "Si tienes muchos registros, también puedes cargar cursos, salas, asignaturas y docentes masivamente usando «Importar desde Excel» en la barra lateral.",
  },
  salas: {
    summary:
      "Elige la modalidad de uso de salas, vincula salas base a cada curso y registra recintos especiales.",
    whatToDo: [
      "Selecciona cómo operan las salas en tu colegio: sala fija por curso con recintos especiales, sala fija estricta o rotación por asignatura.",
      "En «Salas por curso», vincula una sala base a cada curso o usa el botón de creación masiva para generarlas automáticamente.",
      "En «Todas las salas», agrega los recintos especiales disponibles (laboratorios, gimnasio, sala de computación, biblioteca/CRA, taller TP, etc.).",
    ],
    considerations: [
      "La modalidad elegida se guarda como una regla estricta que condiciona toda la asignación de espacios del generador.",
      "Si en el paso siguiente una asignatura exige un tipo de recinto (ej. Gimnasio o Laboratorio), debes tener al menos una sala de ese tipo creada aquí.",
      "Define correctamente el piso y la capacidad de cada sala para evitar choques con la matrícula o las necesidades de accesibilidad.",
    ],
  },
  asignaturas: {
    summary:
      "Elige asignaturas del catálogo oficial MINEDUC o crea asignaturas propias con su color y requisitos.",
    whatToDo: [
      "Explora las pestañas del catálogo MINEDUC (Parvularia, Plan común, Electivos HC y especialidades TP) y agrega en bloque las que imparte tu colegio.",
      "Crea asignaturas personalizadas (ej. talleres propios o formación institucional) si no aparecen en el catálogo.",
      "En «Mis asignaturas», ajusta el color para la grilla, el peso cognitivo y el tipo de sala requerida si corresponde.",
    ],
    considerations: [
      "Indicar un «Tipo de sala requerida» obliga al generador a ubicar esa asignatura en un recinto compatible (respetando la modalidad de salas).",
      "El peso cognitivo (1 = ligero, 2 = medio, 3 = alto) se utiliza en las reglas pedagógicas para equilibrar la carga diaria de los cursos.",
      "Elegir colores bien diferenciados facilita leer e inspeccionar los horarios generados en el último paso.",
    ],
  },
  docentes: {
    summary:
      "Registra el cuerpo docente con sus horas de contrato, tope lectivo Ley 20.903 y asignaturas habilitadas.",
    whatToDo: [
      "Crea cada docente ingresando su nombre, correo opcional, horas de contrato semanal y color identificador.",
      "Verifica su proporción lectiva/no lectiva (Ley 20.903) o ajusta manualmente el tope de bloques lectivos si tiene una condición especial.",
      "Marca las asignaturas que puede impartir cada docente para acelerar la selección al armar el Plan de estudios.",
    ],
    considerations: [
      "El tope de bloques lectivos se calcula automáticamente según Ley 20.903 (65/35 general o 60/40 en 1°–4° Básico); usa «Recalcular Ley 20.903» si necesitas actualizarlo en bloque.",
      "Si la carga asignada a un docente supera su tope lectivo, el sistema lo marcará como sobrecargado y advertirá en la validación previa.",
      "Los días u horarios en que un docente no está disponible en el colegio se configuran en el paso 7 (Reglas).",
    ],
  },
  plan: {
    summary:
      "Asigna a cada curso sus asignaturas, bloques semanales, docentes y grupos sincronizados.",
    whatToDo: [
      "Selecciona cada curso en la columna izquierda y agrega todas las asignaturas que debe cursar durante la semana.",
      "Define para cada asignatura sus bloques semanales, el docente titular y si requiere bloques consecutivos (pares de 90 min).",
      "Usa «Copiar plan» para replicar rápidamente la malla de un curso hacia cursos paralelos del mismo nivel.",
    ],
    considerations: [
      "La suma efectiva de bloques de un curso no puede superar el total de bloques disponibles de su jornada.",
      "Usa un «Grupo sincronizado» (mismo código) para electivos, talleres o grupos divididos que deben ocurrir exactamente al mismo horario: cuentan una sola vez en el cupo semanal del curso.",
      "Puedes añadir co-docentes o apoyo PIE (educador diferencial) por una cantidad parcial o total de bloques sin generar choques con otros cursos.",
    ],
  },
  reglas: {
    summary:
      "Configura restricciones estrictas y preferencias flexibles que guiarán la generación del horario.",
    whatToDo: [
      "Describe en el Asistente IA qué restricción necesitas (ej. disponibilidad de un profesor o bloque fijo) o explora el catálogo por categoría.",
      "Activa y parametriza las reglas necesarias indicando a quién aplican (Global, Docente, Asignatura, Curso o Sala).",
      "Revisa en la pestaña «Reglas activas» el listado consolidado y ajusta o elimina las que ya no correspondan.",
    ],
    considerations: [
      "Las reglas Estrictas son obligatorias: si se contradicen entre sí o dejan sin espacio al docente/curso, quedarán bloques sin ubicar.",
      "Las reglas Flexibles son prioritarias: el generador intenta cumplirlas y descuenta puntaje si hay conflicto, según su penalización.",
      "Es recomendable partir con las reglas estrictas indispensables (ej. indisponibilidad docente) e ir agregando preferencias flexibles de forma gradual.",
    ],
  },
  resultado: {
    summary:
      "Valida las precondiciones, genera propuestas de horario, ajusta bloques manualmente y exporta.",
    whatToDo: [
      "Haz clic en «Validar» para verificar que no existan sobrecargas docentes, falta de salas o exceso de bloques antes de generar.",
      "Pulsa «Generar horario» para crear una nueva versión y revísala por curso, por docente, por sala o en la sábana maestra.",
      "Arrastra bloques para permutarlos, fíjalos con candado si deseas mantenerlos intactos y exporta la versión final en PDF o paquete completo (ZIP).",
    ],
    considerations: [
      "Los bloques fijados con candado se respetan al regenerar una nueva versión a partir de la actual.",
      "El botón deshacer revierte el último movimiento o intercambio manual que hayas realizado.",
      "Revisa siempre el indicador de conflictos y el puntaje de calidad en la barra superior antes de compartir o exportar el horario.",
    ],
  },
};
