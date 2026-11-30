# Seguridad API: suite independiente RNF02

**Objetivo:** comprobar autenticación y autorización del recurso de producto y de listados administrativos en SQL QA aislado. El caso del catálogo `TC-NF-SEG-001` exige que un cliente no pueda crear un producto, que el catálogo no cambie y que no se exponga información administrativa. La suite amplía ese caso con token ausente/inválido y otros listados protegidos.

| Comprobación | Dato | Esperado | Resultado local |
| --- | --- | --- | --- |
| Perfil sin token | Sin encabezado Authorization | HTTP 401, sin contraseña ni traza | Aprobado |
| Perfil con token inválido | `Bearer invalid.qa.token` | HTTP 401, sin contraseña ni traza | Aprobado |
| Cliente crea producto | Cuenta sintética cliente; nombre aleatorio | HTTP 403, sin contraseña ni traza | Aprobado |
| Cliente lee pedidos administrativos | Mismo token cliente | HTTP 403, sin datos administrativos | Aprobado |
| Cliente lee usuarios administrativos | Mismo token cliente | HTTP 403, sin datos administrativos | Aprobado |
| Producto denegado no publicado | Consulta posterior al catálogo | HTTP 200 y ausencia del nombre rechazado | Aprobado |

La ejecución local del 30 de noviembre de 2026 aprobó **6/6** comprobaciones. Se conservaron [resultados JSON](evidencia-seguridad-2026-11-30/results.json) y [JUnit](evidencia-seguridad-2026-11-30/junit.xml). La suite emite JUnit/JSON, se ejecuta como etapa `Security` en Jenkins y GitHub Actions y se contabiliza separadamente en el informe de calidad.

El mismo commit `6cc0428` aprobó **6/6** en [GitHub Actions run 46357235399](https://github.com/LeWallcroft/dulcemiel-calidad/actions/runs/46357235399) y [Jenkins #11](http://localhost:8080/job/DulceMiel-QA/11/); ambos Quality Gates terminaron `SUCCESS`. Las salidas por comprobación están en [GitHub](evidencia-ci-2026-11-30/github-security-results.json) y [Jenkins](evidencia-ci-2026-11-30/jenkins-security-results.json).

**Límite:** este resultado demuestra los controles RNF02 seleccionados en QA. No es una auditoría de penetración ni valida todas las dependencias. El `npm audit` histórico requiere revisión de dependencias, explotación posible y ruta de uso antes de convertir sus alertas en defectos confirmados. El usuario real y la liberación productiva no forman parte de esta prueba.

## Riesgo de dependencias observado

El 30 de noviembre se ejecutó `npm audit --json --omit=dev` sobre `frontend/package-lock.json` (SHA-256 `D6DE58328F866D0DCF0B0332F3FCD1612C464C74957BD0B46D5337D2A94562B8`). El [JSON de la consulta](evidencia-seguridad-2026-11-30/frontend-npm-audit-prod.json) (SHA-256 `DF935CD8F7C5EEB100CADC5BFDD6EEC8BA5C6E4F459C344A98DA110C163270CE`) indica **8 paquetes de dependencias de producción señalados: 4 de severidad alta y 4 moderada; 0 críticos**. Los ocho pertenecen a Angular 17. Esto es un resultado del inventario de dependencias, no ocho defectos explotables confirmados ni ocho fallos de la suite API.

Las rutas de explotación de los avisos todavía requieren revisión frente al uso real del frontend. La actualización indicada por el auditor para estos paquetes cambia de versión mayor; se debe planificar como una migración de Angular con regresión completa de interfaz, accesibilidad y seguridad. Hasta ese análisis, el riesgo de dependencias queda **abierto** y no se declara seguridad integral aprobada por el 6/6 de autorización.
