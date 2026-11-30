USE [DulceMielBD];
GO
-- Datos exclusivamente sintéticos para el criterio 5.
INSERT INTO dbo.productos (nombre, descripcion, precio, stock, categoria)
VALUES (N'Miel QA', N'Miel de prueba para la auditoría', 12.50, 5, N'Alimentos');
GO
-- Cuentas sintéticas para revisión manual; hashes BCrypt de QA/credenciales-manuales.qa.json.
INSERT INTO dbo.usuarios (nombre, email, password, rol) VALUES
(N'Administrador QA', N'qa_admin@example.test', N'$2b$10$ZxK0bMgQ4H7JMi97dVZbD.OO1m0LXCxNkvY2Kq19hDnlR1gA5TEAi', N'admin'),
(N'Empleado QA', N'qa_empleado@example.test', N'$2b$10$pHIItZd.5OjybBCfrO/DCO1i6GU4L3tK/vPWqkPaYHPkYPAwOCvsO', N'empleado'),
(N'Cliente QA', N'qa_cliente@example.test', N'$2b$10$gACR9eBH7iX6b/J8.uixt.eZqPYw0f4FqhIZoYv4vXQPuXKCpk6a.', N'usuario');
GO
