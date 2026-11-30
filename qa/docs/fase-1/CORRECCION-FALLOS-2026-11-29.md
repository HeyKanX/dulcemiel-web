# Fase 1: corrección de los dos fallos vigentes

**Base:** candidato `70e9995ea4585075117bc68eaa3ef5b38b170fa2`. **Entorno de retest:** pila Docker Compose QA aislada `dmqa-phase1`, SQL Server con `qa/infra/seed.sql`, backend y Angular, navegador headless. Los resultados de este documento son **locales y previos a CI del nuevo commit**.

## `TC-NF-INT-002` / `DEF-INT-006`

Se reprodujo el fallo: tras recargar `/productos` con sesión activa, la API directa devolvió HTTP 200 con `Miel QA`, pero el navegador no envió la solicitud de catálogo. Una traza temporal y limitada al nombre/mensaje del error registró `NG0200: Circular dependency in DI detected for InjectionToken HTTP_INTERCEPTORS`. `AuthService` consultaba el perfil al construirse mientras `JwtInterceptor` inyectaba el propio `AuthService`.

El interceptor ahora obtiene el token de `localStorage`, la misma fuente donde `AuthService` lo guarda y elimina al iniciar/cerrar sesión. Ya no depende de `AuthService` durante su construcción. Se retiró la traza temporal del componente. El caso pasó después de la corrección y Behave completo aprobó **10/10 escenarios**.

- [Fallo y `NG0200` observados](evidencia-local-2026-11-29/int-002-diagnostico-ng0200.xml)
- [Caso aprobado tras la corrección](evidencia-local-2026-11-29/int-002-retest.xml)
- [Regresión funcional del módulo de carrito](evidencia-local-2026-11-29/behave-carrito-regresion.xml)

## `TC-NF-ACC-009` / `DEF-ACC-003`

El resultado GitHub Actions #1 mostró `0/7` campos **sin etiqueta**: los `<label for>` del candidato ya estaban bien asociados. El fallo real era que los siete campos no tenían `aria-describedby`, por lo que ayudas y errores de validación no quedaban asociados programáticamente. Se añadieron descripciones presentes para cada campo, texto de error cuando un campo obligatorio queda inválido, `aria-invalid` para esos campos y `role="alert"` para el mensaje global.

El test Playwright ahora comprueba que el elemento descrito existe y contiene texto, y que los cuatro campos obligatorios vacíos quedan asociados a su mensaje de validación. La suite seleccionada aprobó **8/8 casos** en la pila correcta.

- [Resultados por caso](evidencia-local-2026-11-29/playwright-results.json)
- [JUnit de Playwright](evidencia-local-2026-11-29/playwright-junit.xml)
- [Captura del checkout](evidencia-local-2026-11-29/TC-NF-ACC-009.png)

## Regresión y límite

Angular compiló en configuración de desarrollo y las pruebas unitarias aprobaron **8/8** en Chrome Headless; Karma reportó líneas **68/93 (73,11 %)** y ramas **14/25 (56 %)** en este retest local. Se actualizó el test del interceptor para verificar que añade el token presente en `localStorage` y no añade encabezado cuando falta. La primera ejecución de la suite Playwright seleccionada tuvo dos errores de preparación porque leyó un estado Compose antiguo; no se cuentan como defectos del producto. Se repitió con el identificador de la pila QA activa y aprobó 8/8, conservando el resultado inicial como antecedente local.

El escaneo axe completo identificó dos causas adicionales: el menú de cuenta usaba un `aria-label` que omitía el nombre visible, y el campo Cantidad del detalle carecía de asociación `for/id`. Las apariciones del menú en varias rutas son un solo defecto raíz. Se retiró el nombre que reemplazaba el texto visible, se añadió `aria-haspopup`, y se asoció Cantidad con su etiqueta. El primer retest dejó **0 violaciones** y una comprobación de contraste inconclusa sobre texto claro en un degradado. Se sustituyó ese degradado por verde sólido (`#1f6b4d`); el contraste calculado con `#fff8e7` es **6,07:1**. El escaneo final obtuvo **0 violaciones, 0 inconclusas y 0 errores de navegación en 9 rutas**.

- [Hallazgos axe iniciales](evidencia-local-2026-11-29/axe-primer-hallazgos.csv)
- [Resumen axe final](evidencia-local-2026-11-29/axe-final-resumen.json)
- [Resultado axe final por ruta y regla](evidencia-local-2026-11-29/axe-final-resultados.json)

## Verificación en CI y cierre de fase 1

Se ejecutó el mismo commit de código y pruebas, `df89d72b9c552c50e2fbca4cad4f72f9d087c6bd`, en [GitHub Actions run 46341351886](https://github.com/LeWallcroft/dulcemiel-calidad/actions/runs/46341351886) y [Jenkins DulceMiel-QA #9](http://localhost:8080/job/DulceMiel-QA/9/). Ambos terminaron **SUCCESS**, incluyeron el Quality Gate aprobado y dejaron reportes de la corrida. La publicación en TestLink estuvo desactivada; sí se validó el mapeo y se generó `current-run.json` en ambos.

| Evidencia | GitHub Actions | Jenkins #9 |
| --- | ---: | ---: |
| IDs automatizados con resultado | 36/36 aprobados | 36/36 aprobados |
| `TC-NF-INT-002` | aprobado | aprobado |
| `TC-NF-ACC-009` | aprobado | aprobado |
| Rutas axe-core | 9/9 aprobadas; 0 violaciones, 0 inconclusas, 0 errores de navegación | 9/9 aprobadas; 0 violaciones, 0 inconclusas, 0 errores de navegación |
| K6 | 6/6 perfiles con 5/5 umbrales cada uno | 6/6 perfiles con 5/5 umbrales cada uno |
| Cobertura Java, líneas / ramas | 235/469 = 50,11 % / 104/362 = 28,73 % | 235/469 = 50,11 % / 104/362 = 28,73 % |
| Cobertura Angular, líneas / ramas | 68/93 = 73,12 % / 14/25 = 56 % | 68/93 = 73,12 % / 14/25 = 56 % |

Se conservaron los [resúmenes de GitHub Actions](evidencia-ci-2026-11-29/github-quality-summary.json), [resúmenes de Jenkins](evidencia-ci-2026-11-29/jenkins-quality-summary.json), [resultados por ID de GitHub Actions](evidencia-ci-2026-11-29/github-current-run.json), [resultados por ID de Jenkins](evidencia-ci-2026-11-29/jenkins-current-run.json), XML de Behave de [GitHub Actions](evidencia-ci-2026-11-29/github-behave-carrito.xml) y [Jenkins](evidencia-ci-2026-11-29/jenkins-behave-carrito.xml), capturas del checkout de [GitHub Actions](evidencia-ci-2026-11-29/github-TC-NF-ACC-009.png) y [Jenkins](evidencia-ci-2026-11-29/jenkins-TC-NF-ACC-009.png), y resúmenes axe derivados del JSON completo de [GitHub Actions](evidencia-ci-2026-11-29/github-axe-summary.json) y [Jenkins](evidencia-ci-2026-11-29/jenkins-axe-summary.json). Cada resumen axe incluye el SHA-256 de su fuente archivada en el pipeline.

Con esta evidencia se cierran en el [registro de defectos](../../metrics/defect-register.json) `DEF-INT-006`, `DEF-ACC-003`, `DEF-ACC-007`, `DEF-ACC-008` y `DEF-ACC-009`. El registro conserva **7 defectos históricos abiertos**; los 36/36 aprobados de este build no prueban por sí solos el cierre de todos ellos. El valor `confirmed_count=0` del resumen CI significa cero defectos confirmados **vinculados a casos fallidos de esta corrida**, no cero defectos pendientes en el registro. El resumen fue generado antes de este cambio documental y por eso muestra 12 abiertos en su instantánea; el registro actualizado tiene 7.

## Brechas que continúan para el cierre del proyecto

El catálogo tiene 49 casos: 36 con resultado automatizado en esta corrida y **13 sin resultado**. De esos 13, 11 son brechas de automatización y 2 son exclusivamente manuales; la clasificación de automatización sigue siendo 36/47 = **76,60 %**, mientras la cobertura de ejecución del catálogo es 36/49 = **73,47 %**. No debe confundirse el 100 % de aprobación de los 36 ejecutados con el 100 % de objetivos o requisitos.

`defect_leakage` permanece **N/A** porque no existe una liberación con ventana de observación y fuente de incidencias posliberación vinculada. La tasa flaky del commit actual también es **N/A** porque el fingerprint no coincide con la muestra histórica; el 0/8 en tres corridas pertenece a otro commit y entorno. Para medirla aquí se requieren repeticiones controladas sobre este SHA. El reporte conserva 9 hallazgos SpotBugs existentes (0 nuevos) y 0 diagnósticos TypeScript nuevos. Jenkins mostró un aviso de `npm audit` de 74 dependencias reportadas (4 low, 36 moderate, 29 high, 5 critical); requiere auditoría y triage por dependencia, alcance y ruta de uso antes de tratarlo como defectos confirmados del producto.

La **fase 1 de corrección y retest** queda cerrada para los cinco defectos indicados. El cierre del proyecto según la nueva rúbrica requiere completar los 13 casos sin resultado, reconciliar los 7 defectos históricos, medir estabilidad actual y leakage con fuente válida, y consolidar la trazabilidad de objetivos y resultados. Un cambio posterior de código o pruebas exige otro retest.
