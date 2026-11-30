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

Los defectos corregidos localmente permanecen `confirmed_open` con `fix_status=implemented_locally_pending_ci` en el registro. Para cerrarlos se requiere ejecutar el pipeline sobre el nuevo SHA, enlazar sus artefactos y comprobar que las suites y el Quality Gate aprueban. Un cambio posterior de código o pruebas exige otro retest.
