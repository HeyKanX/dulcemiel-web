# Informe de calidad y validación de la nueva rúbrica

**Proyecto:** Dulce Miel. **Versión evaluada:** `6cc0428c703caf7ecd56b8b8630a01f68158a221` (código de aplicación `b1908ca`, más suite de seguridad y documentación). **Entorno:** SQL Server, Spring Boot y Angular en Docker Compose QA aislado; datos sintéticos. Azure no es productivo ni tiene usuarios naturales. **Fecha:** 30 de noviembre de 2026.

### Accesos de revisión manual QA

La pila efímera `dmqa-phase2` se recreó para restaurar cuentas de prueba. La causa era doble: los hashes heredados de `schema.sql` no correspondían a las contraseñas temporales publicadas para Azure, y la semilla `qa/infra/seed.sql` solo insertaba `qa_admin@example.test` sin una contraseña conocida. Se agregaron tres cuentas sintéticas con hashes BCrypt documentados en la semilla y las contraseñas de [`credenciales-manuales.qa.json`](../../infra/credenciales-manuales.qa.json). Se reconstruyó la imagen init antes de recrear la base porque Docker estaba reutilizando la copia anterior de la semilla.

Las tres cuentas responden HTTP 200 con su rol esperado; además administrador y cliente iniciaron sesión desde `http://127.0.0.1:4202/`. Los datos de acceso son solo para QA local y no se deben usar en Azure/producción. El servicio `dmqa-phase2-manual-proxy` debe seguir activo para esa URL.

## Dictamen verificable

[GitHub Actions run 46357235399](https://github.com/LeWallcroft/dulcemiel-calidad/actions/runs/46357235399) y [Jenkins #11](http://localhost:8080/job/DulceMiel-QA/11/) terminaron **SUCCESS** con el mismo SHA. El [resumen GitHub](evidencia-ci-2026-11-30/github-quality-summary.json), [resumen Jenkins](evidencia-ci-2026-11-30/jenkins-quality-summary.json) y sus [resultados por ID](evidencia-ci-2026-11-30/github-current-run.json) / [Jenkins](evidencia-ci-2026-11-30/jenkins-current-run.json) concuerdan en **47 de 47 casos automatizados aprobados**. La [matriz integral](MATRIZ-INTEGRAL-49-CASOS-2026-11-30.md) contiene los 49 IDs, requisitos, precondiciones, datos, pasos, esperado, obtenido y evidencia: **47 aprobados, 0 fallidos y 2 pendientes de Narrador**. La aprobación de ejecutados es 100%; la ejecución del catálogo es 47/49 = 95,92%. No se afirma 100% de todos los objetivos ni de toda la rúbrica.

## Trazabilidad de pruebas y herramientas

| Familia | Evidencia de ambos CI | Resultado e interpretación |
| --- | --- | --- |
| Unitarias e integración SQL/API | Surefire, JaCoCo, Karma; `ApiSqlServerIntegrationTest` | Maven 31/31, incluidos 12/12 métodos SQL; Angular 8/8. Los métodos SQL están dentro de los 31, no se suman otra vez. |
| Integración API | Newman, 32 solicitudes | 33/33 aserciones; el conteo es de aserciones y no de IDs únicos. |
| Aceptación y funcionales | Behave/Selenium y Playwright | 10/10 escenarios Behave y 14/14 casos Playwright. El `current-run.json` desduplica el catálogo a 47 IDs. |
| Accesibilidad y compatibilidad | axe-core y Playwright | 9/9 rutas axe sin violaciones ni comprobaciones inconclusas; 1/1 prueba compuesta de motores y viewports. La lectura hablada necesita verificación humana. |
| Seguridad | Suite API independiente RNF02 | 6/6 controles de autenticación/autorización, [JUnit GitHub](evidencia-ci-2026-11-30/github-security-junit.xml), [JUnit Jenkins](evidencia-ci-2026-11-30/jenkins-security-junit.xml) y [alcance](SEGURIDAD-RNF02.md). |
| Rendimiento, carga y estrés | K6, seis perfiles | 6/6 perfiles; 30/30 umbrales. Incluye humo, base, moderado, estrés progresivo, pico y sostenida. [Estrés GitHub](evidencia-ci-2026-11-30/github-k6-stress-summary.json), [sostenida GitHub](evidencia-ci-2026-11-30/github-k6-sustained-summary.json), [estrés Jenkins](evidencia-ci-2026-11-30/jenkins-k6-stress-summary.json), [sostenida Jenkins](evidencia-ci-2026-11-30/jenkins-k6-sustained-summary.json). |
| Análisis estático | SpotBugs y compilador TypeScript | 9 hallazgos Java existentes frente a la línea base, 0 nuevos; 0 diagnósticos TypeScript. Los 9 requieren revisión, no son automáticamente 9 defectos del registro. |

Los reportes visuales [GitHub](evidencia-ci-2026-11-30/github-quality-report.html) y [Jenkins](evidencia-ci-2026-11-30/jenkins-quality-report.html) incluyen tablas por suite, cobertura, umbrales, trazabilidad de objetivos y fuentes. TestLink validó el mapa de IDs; la publicación externa se dejó desactivada en Jenkins y no se interpreta como un caso fallido. Los artefactos completos permanecen en ambas corridas CI.

## Métricas con denominador y alcance

| Indicador | Resultado | Límite |
| --- | ---: | --- |
| Aprobación de IDs automatizados ejecutados | 47/47 = **100%** en ambos CI | Dos casos manuales no entran en el denominador. |
| Cobertura de ejecución del catálogo | 47/49 = **95,92%** | `TC-NF-ACC-003` y `TC-NF-ACC-011` pendientes. |
| Automatización de casos aplicables | 47/47 = **100%** | Dos casos exclusivamente manuales excluidos según clasificación; brecha de automatización 0. |
| JaCoCo Java, líneas / ramas | 250/484 = **51,65%** / 115/366 = **31,42%** | Cobertura de código; el 100% de aprobación no la reemplaza. |
| Karma Angular, líneas / ramas | 68/93 = **73,12%** / 14/25 = **56,00%** | Denominadores propios del frontend. |
| Flaky en muestra controlada | 0/14 = **0%**, tres repeticiones sin reintentos | Fingerprint de aplicación y runner coincide; no se extrapola a todos los casos. |
| Defectos confirmados asociados a fallos de esta corrida | **0/47** | Es un conteo observado del build, no el histórico del registro ni una prueba de ausencia de defectos. |
| Registro histórico reconciliado | **12 cerrados: 3 Alta y 9 Media; 7 cerrados en fase 2** | Los reportes CI se generaron antes de actualizar el registro y aún muestran 7 abiertos en su instantánea. |
| Defect leakage | **N/A; bloqueado** | Sin versión liberada, fecha, ventana y fuente de incidentes productivos. `null` no representa 0%. |

El estrés de GitHub alcanzó 600 VUs, 5/5 umbrales, p95 de solicitud 10,89 ms y 0% de errores medidos; el pico alcanzó 1000 VUs, 5/5 umbrales, p95 320,98 ms y 0% de errores. La carga sostenida usó 100 VUs durante 10 minutos y aprobó 5/5 umbrales. Son resultados de QA aislado para esos patrones y no una predicción de capacidad productiva.

## Defectos, causas y riesgos

Se reconciliaron los siete defectos que seguían abiertos tras fase 1: `DEF-ACC-001`, `002`, `004`, `005`, `006` y `DEF-F-004`, `005`. Los casos asociados aprobaron en ambos CI, y el [registro](../../metrics/defect-register.json) conserva la evidencia histórica, severidad, causa observada y retest. `DEF-ACC-004` cierra la ausencia de nombre programático observada por axe y el DOM; no aprueba por inferencia la escucha real de `TC-NF-ACC-003`. El cambio de cantidad tiene regiones `aria-live` verificadas; la audición efectiva se limita a lo que pueda probarse manualmente.

Las causas técnicas corregidas incluyen validaciones numéricas y rechazo sin mutación, reserva condicional de stock para dos compras concurrentes, asociaciones de etiquetas/errores y estado activo de navegación. Su retest está en [resultados de fase 2](MATRIZ-Y-RESULTADOS-2026-11-29.md), JUnit SQL y los dos pipelines. El riesgo de dependencias sigue abierto: [auditoría `npm audit --omit=dev`](evidencia-seguridad-2026-11-30/frontend-npm-audit-prod.json) señaló 8 paquetes Angular de producción (4 altos, 4 moderados, 0 críticos). Esas alertas necesitan triage de ruta de uso y una migración mayor controlada; no se suman como defectos explotables confirmados. La suite API 6/6 no cubre ese riesgo.

## Objetivos y criterio de cierre

| Objetivo | Evidencia actual | Dictamen |
| --- | --- | --- |
| OE1 · historias y criterios | La matriz referencia HU01–HU09 y CA01–CA34 sin huecos en esa secuencia. | Trazabilidad del catálogo demostrada; falta cotejar una fuente canónica independiente/versionada para declarar cobertura del 100% de requisitos. |
| OE2 · diseño de casos | 49 filas con los ocho campos exigidos y IDs únicos; resultados actuales separados de estados históricos. | Integridad de campos comprobada; mantener revisión semántica de requisitos y datos. |
| OE3 · unidad, integración y TDD | 31/31 backend, 12/12 SQL dentro de ellos, 8/8 frontend; cobertura separada. | Pruebas aprobadas; cobertura de ramas Java 31,42% es prioridad de mejora. |
| OE4 · funcional y aceptación | 47/47 IDs automatizados aprobados; 2 casos manuales sin acta. | Aprobado en el alcance ejecutado; cobertura del catálogo 95,92%. |
| OE5 · no funcional | K6 6/6, axe 9/9, compatibilidad 1/1, seguridad API 6/6. | Alcance medido aprobado; lector de pantalla y dependencias pendientes. |
| OE6 · automatización y CI/CD | 47/47 aplicables automatizados; Jenkins y GitHub Actions SUCCESS. | Supera la meta de automatización ≥75%. |
| OE7 · métricas | Cobertura, aprobación, defectos/severidad, estática, K6, flaky y automatización con fuentes. | Reporte verificable; leakage no calculable sin release. No se inventa porcentaje global sin ponderación de la rúbrica. |

## Acciones restantes y conclusión

1. Ejecutar [el protocolo con Narrador](PROCEDIMIENTO-NARRADOR.md) para `TC-NF-ACC-003` y `TC-NF-ACC-011`; registrar versión, palabras escuchadas, foco, resultado y evidencia. Actualizar la matriz solo con observaciones reales y abrir/reabrir defecto si falla.
2. Revisar las alertas Angular de producción por ruta de uso y planificar la migración mayor en una rama separada, con regresión de interfaz y seguridad. Incrementar pruebas de ramas Java a partir de los caminos sin cubrir de JaCoCo.
3. Versionar la lista canónica de historias y criterios y cotejarla con la matriz. Tras una liberación productiva real, registrar commit, fecha, ventana cerrada y fuente de incidencias para calcular leakage con denominador válido.

**Conclusión:** la versión evaluada logró dos pipelines verdes, 47/47 casos automatizados aprobados y métricas trazables. El producto todavía no acredita el 100% de la rúbrica: faltan dos observaciones con Narrador, la conciliación canónica de requisitos y el triage de dependencias; leakage permanece legítimamente bloqueado hasta la liberación. Un cero observado en las suites se conserva como medición acotada, nunca como sustituto de un dato inexistente.
