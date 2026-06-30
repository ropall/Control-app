Requerimiento de Producto: App de Metas de Ahorro (Microservicio)
De: RopallDev (Product Owner)
Para: Equipo de Desarrollo (IA)
Contexto: Creación de un módulo independiente de metas de ahorro, estructurado como microservicio para futura integración en un ecosistema integral de finanzas personales.

Hola equipo,

Actualmente queremos desarrollar una herramienta dedicada exclusivamente a la gestión de objetivos de ahorro. Necesitamos construir esta aplicación de manera que funcione de forma autónoma en su primera fase, pero con una arquitectura de backend (API-first) pensada para integrarse sin fricción a un sistema mayor de finanzas personales que desarrollaremos más adelante.

Necesitamos implementar las siguientes funcionalidades principales:

Gestión de Metas Ilimitadas: Capacidad de crear múltiples objetivos de ahorro, definiendo un nombre, monto objetivo total y fecha límite de cumplimiento.

Visualización y Seguimiento (Dashboard):

Todos los ahorros activos deben visualizarse a modo de lista.

Cada elemento de la lista debe mostrar visualmente una barra de progreso.

Los datos numéricos obligatorios a mostrar por cada meta son: el valor actual (ahorrado), el valor objetivo y el valor restante por ahorrar.

Ordenamiento Inteligente por Prioridad: El sistema debe ordenar automáticamente la lista de objetivos basándose en sus fechas límite. La prioridad más alta la tendrán las fechas más próximas a vencer, apareciendo en la parte superior de la lista.

Registro Dinámico de Aportes: Interfaz fluida, fácil y rápida para ir ingresando las sumas de dinero que se van agregando al ahorro real de un objetivo específico, actualizando su barra de progreso en tiempo real.

Edición Segura de Objetivos: El usuario debe poder modificar los parámetros de una meta (monto, fecha, nombre) si lo requiere. Como medida de seguridad, cualquier modificación sustancial o eliminación debe disparar un modal de confirmación explícita antes de aplicarse.

Bóveda de Metas Culminadas: Una vez que el "valor actual" iguale o supere el "valor objetivo", la meta debe desaparecer automáticamente de la lista principal de ahorros activos y trasladarse a una sección de "Objetivos Logrados" para su consulta histórica.

Restricciones y Reglas de Negocio:

Arquitectura de Microservicio (API-First): El backend debe construirse como una API completamente independiente e interoperable. Aunque ahora funcionará con su propio frontend dedicado, su estructura de datos y endpoints deben estar preparados para ser consumidos por un ecosistema financiero centralizado en el futuro.

Independencia de la Base de Datos: En esta etapa inicial, el esquema de datos debe aislar y resolver las entidades de Objetivos y Aportes por sí solas, sin depender de tablas o módulos de ingresos/gastos que aún no han sido diseñados.

Diseño 100% Responsivo: La aplicación debe funcionar de manera impecable tanto en dispositivos móviles (para registrar aportes de dinero sobre la marcha) como en PC (para la planificación y visualización general).

Por favor, analicen estos requerimientos para empezar a desglosar las tareas, definir los endpoints de la API y generar el PRD o los issues correspondientes.
