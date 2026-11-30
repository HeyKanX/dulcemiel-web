# Informe de calidad y validación de la nueva rúbrica

**Proyecto:** Dulce Miel. **Versión de CI evaluada:** `6cc0428c703caf7ecd56b8b8630a01f68158a221` (código de aplicación `b1908ca`, más suite de seguridad y documentación). **Cambio posterior en validación local:** coordinación de pago por WhatsApp. **Entorno:** SQL Server, Spring Boot y Angular en Docker Compose QA aislado; datos sintéticos. Azure no es productivo ni tiene usuarios naturales. **Fecha:** 30 de noviembre de 2026.

### Accesos de revisión manual QA

La pila efímera `dmqa-phase2` se recreó para restaurar cuentas de prueba. La causa era doble: los hashes heredados de `schema.sql` no correspondían a las contraseñas temporales publicadas para Azure, y la semilla `qa/infra/seed.sql` solo insertaba `qa_admin@example.test` sin una contraseña conocida. Se agregaron tres cuentas sintéticas con hashes BCrypt documentados en la semilla y las contraseñas de [`credenciales-manuales.qa.json`](../../infra/credenciales-manuales.qa.json). Se reconstruyó la imagen init antes de recrear la base porque Docker estaba reutilizando la copia anterior de la semilla.

Las tres cuentas responden HTTP 200 con su rol esperado; además administrador y cliente iniciaron sesión desde `http://127.0.0.1:4202/`. Los datos de acceso son solo para QA local y no se deben usar en Azure/producción. El servicio `dmqa-phase2-manual-proxy` debe seguir activo para esa URL.

## Dictamen verificable

[GitHub Actions run 46357235399](https://github.com/LeWallcroft/dulcemiel-calidad/actions/runs/46357235399) y [Jenkins #11](http://localhost:8080/job/DulceMiel-QA/11/) terminaron **SUCCESS** con el mismo SHA. El [resumen GitHub](evidencia-ci-2026-11-30/github-quality-summary.json), [resumen Jenkins](evidencia-ci-2026-11-30/jenkins-quality-summary.json) y sus [resultados por ID](evidencia-ci-2026-11-30/github-current-run.json) / [Jenkins](evidencia-ci-2026-11-30/jenkins-current-run.json) concuerdan en **47/47 IDs automatizados aprobados** para el catálogo base de 49 casos. La [matriz integral ampliada](MATRIZ-INTEGRAL-50-CASOS-2026-11-30.md) incluye ese catálogo más `TC-F-026`, requisito nuevo de WhatsApp: **47 aprobados en CI, 2 fallidos manuales y 1 pendiente de aceptación/CI**. El subconjunto base con resultado es 47/49 = **95,92%**; no se presenta como tasa del catálogo ampliado. Las pruebas unitarias locales posteriores pasan 10/10 y `ng build` termina correctamente, pero el flujo nuevo aún requiere corrida CI y aceptación de la apertura/enlace. No se afirma 100% de todos los objetivos ni de toda la rúbrica.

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
| Aprobación de casos base con resultado | 47/49 = **95,92%** | No incluye el nuevo `TC-F-026`; los dos casos manuales fallaron. |
| Cobertura de resultado de catálogo ampliado | 49/50 = **98,00%** | 47 aprobados, 2 fallidos y 1 `TC-F-026` pendiente de aceptación/CI. |
| Automatización de casos aplicables | Catálogo base CI 47/47 = **100%**; clasificación ampliada 47/48 = **97,92%** | Dos casos exclusivamente manuales excluidos; `TC-F-026` es brecha de automatización de aceptación integrada, aunque tiene pruebas unitarias locales. |
| JaCoCo Java, líneas / ramas | 250/484 = **51,65%** / 115/366 = **31,42%** | Cobertura de código; el 100% de aprobación no la reemplaza. |
| Karma Angular, líneas / ramas | 68/93 = **73,12%** / 14/25 = **56,00%** | Línea base del CI de la versión evaluada; las métricas de cobertura no se recalcularon con las dos pruebas nuevas locales. |
| Flaky en muestra controlada | 0/14 = **0%**, tres repeticiones sin reintentos | Fingerprint de aplicación y runner coincide; no se extrapola a todos los casos. |
| Defectos confirmados asociados a fallos de esta corrida | **0/47** | Es un conteo observado del build, no el histórico del registro ni una prueba de ausencia de defectos. |
| Registro de defectos tras retest manual | **10 cerrados; 2 abiertos (ambos Alta)** | `DEF-ACC-004` reabierto y `DEF-ACC-010` abierto. Los informes CI anteriores contienen una instantánea previa al retest manual. |
| Pruebas locales posteriores al cambio WhatsApp | **10/10 unitarias aprobadas; build aprobado** ([detalle](evidencia-local-2026-11-30/TC-F-026-validacion-local.json)) | Chrome Headless y `ng build`; no reemplaza CI ni la aceptación del clic que abre WhatsApp. El build reportó advertencias de estilo ya existentes. |
| Defect leakage | **N/A; bloqueado** | Sin versión liberada, fecha, ventana y fuente de incidentes productivos. `null` no representa 0%. |

El estrés de GitHub alcanzó 600 VUs, 5/5 umbrales, p95 de solicitud 10,89 ms y 0% de errores medidos; el pico alcanzó 1000 VUs, 5/5 umbrales, p95 320,98 ms y 0% de errores. La carga sostenida usó 100 VUs durante 10 minutos y aprobó 5/5 umbrales. Son resultados de QA aislado para esos patrones y no una predicción de capacidad productiva.

## Defectos, causas y riesgos

Se reconciliaron por CI los siete defectos que seguían abiertos tras fase 1. El retest manual reabrió `DEF-ACC-004` por los mensajes de login que Narrador no anuncia y abrió `DEF-ACC-010` por el contenido de pedidos inalcanzable mediante el recorrido probado. El [registro](../../metrics/defect-register.json) conserva ambas observaciones con severidad alta. Axe/DOM verifican nombres y relaciones programáticas; no sustituyen la comprobación de los anuncios hablados ni del recorrido manual.

Las causas técnicas corregidas incluyen validaciones numéricas y rechazo sin mutación, reserva condicional de stock para dos compras concurrentes, asociaciones de etiquetas/errores y estado activo de navegación. Su retest está en [resultados de fase 2](MATRIZ-Y-RESULTADOS-2026-11-29.md), JUnit SQL y los dos pipelines. El riesgo de dependencias sigue abierto: [auditoría `npm audit --omit=dev`](evidencia-seguridad-2026-11-30/frontend-npm-audit-prod.json) señaló 8 paquetes Angular de producción (4 altos, 4 moderados, 0 críticos). Esas alertas necesitan triage de ruta de uso y una migración mayor controlada; no se suman como defectos explotables confirmados. La suite API 6/6 no cubre ese riesgo.

El flujo esperado confirmado por el usuario es coordinar el pago por WhatsApp después de llenar el carrito. El checkout se actualizó en el árbol de trabajo para que, después de crear el pedido, muestre **Coordinar pago por WhatsApp** dirigido a `+51 969892789`, con número de pedido, resumen de productos y total. No incluye teléfono, dirección, email ni notas personales; el pedido permanece registrado y seguimiento queda disponible. No se afirma que el pago se complete en el sitio ni se envía el mensaje automáticamente. La suite unitaria local valida el enlace y sus datos; falta verificar el flujo en CI y manualmente que el enlace abra el borrador correcto en WhatsApp.

## Objetivos y criterio de cierre

| Objetivo | Evidencia actual | Dictamen |
| --- | --- | --- |
| OE1 · historias y criterios | La matriz referencia HU01–HU09 y CA01–CA34 sin huecos en esa secuencia. | Trazabilidad del catálogo demostrada; falta cotejar una fuente canónica independiente/versionada para declarar cobertura del 100% de requisitos. |
| OE2 · diseño de casos | 50 filas con los ocho campos exigidos e IDs únicos; incluye `TC-F-026` nuevo. | Integridad documentada; formalizar su CA en el inventario canónico y crear su asociación en TestLink antes de la próxima corrida integral. |
| OE3 · unidad, integración y TDD | 31/31 backend y 12/12 SQL dentro de ellos (CI base); 10/10 unitarias frontend locales tras cambio. | Pruebas locales pasan; cobertura de ramas Java 31,42% es prioridad de mejora. |
| OE4 · funcional y aceptación | 47/47 IDs automatizados aprobados en CI base; 2 fallidos manuales; WhatsApp probado unitariamente. | No aprobado integralmente hasta retest de accesibilidad y aceptación/CI para el enlace WhatsApp. |
| OE5 · no funcional | K6 6/6, axe 9/9, compatibilidad 1/1, seguridad API 6/6. | Alcance medido aprobado; lector de pantalla y dependencias pendientes. |
| OE6 · automatización y CI/CD | Base: 47/47 casos aplicables automatizados en CI; con `TC-F-026`, 47/48 (97,92%) clasificados como automatizados. Jenkins y GitHub Actions SUCCESS en la versión base. | Supera la meta de automatización ≥75%; ejecutar la nueva ruta en ambos CI antes de declarar completa su evidencia. |
| OE7 · métricas | Cobertura, aprobación, defectos/severidad, estática, K6, flaky y automatización con fuentes. | Reporte verificable; leakage no calculable sin release. No se inventa porcentaje global sin ponderación de la rúbrica. |

## Acciones restantes y conclusión

1. Corregir y repetir `TC-NF-ACC-003` y `TC-NF-ACC-011` con Narrador; registrar versiones, palabras anunciadas, foco y evidencia de voz o acta. Reproducir el bloqueo de pedidos para aislar la causa en foco, estructura o contenido.
2. Ejecutar CI sobre la implementación de WhatsApp y retestar en navegador QA que, tras crear el pedido, el enlace abra `wa.me` con número y mensaje correctos. El usuario debe verificar el borrador, sin enviarlo durante la prueba.
3. Revisar las alertas Angular de producción por ruta de uso y planificar la migración mayor en una rama separada, con regresión de interfaz y seguridad. Incrementar pruebas de ramas Java a partir de los caminos sin cubrir de JaCoCo.
4. Versionar la lista canónica de historias y criterios y cotejarla con la matriz. Tras una liberación productiva real, registrar commit, fecha, ventana cerrada y fuente de incidencias para calcular leakage con denominador válido.

**Conclusión:** la versión base logró dos pipelines verdes y 47/47 casos automatizados aprobados; el retest manual encontró dos fallos de accesibilidad y la extensión WhatsApp pasa 10/10 pruebas unitarias locales y compilación, con aceptación/CI pendiente. El catálogo ampliado aún no está cerrado (47 aprobados CI, 2 fallidos manuales, 1 pendiente); permanecen dos defectos abiertos, la conciliación canónica de requisitos y el triage de dependencias. Leakage sigue bloqueado hasta una liberación productiva. Los ceros observados se mantienen acotados a sus mediciones.
