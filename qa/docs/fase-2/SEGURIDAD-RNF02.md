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

**Límite:** este resultado demuestra los controles RNF02 seleccionados en QA. No es una auditoría de penetración ni valida todas las dependencias. El `npm audit` histórico requiere revisión de dependencias, explotación posible y ruta de uso antes de convertir sus alertas en defectos confirmados. El usuario real y la liberación productiva no forman parte de esta prueba.
