package com.dulcemiel.backend.controller;

import com.dulcemiel.backend.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.mssqlserver.MSSQLServerContainer;
import org.testcontainers.utility.DockerImageName;
import org.testcontainers.utility.MountableFile;

import java.nio.file.Path;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ApiSqlServerIntegrationTest {
    private static final MSSQLServerContainer SQL = new MSSQLServerContainer(DockerImageName.parse("mcr.microsoft.com/mssql/server:2022-latest"))
            .acceptLicense();

    static {
        SQL.start();
        SQL.copyFileToContainer(MountableFile.forHostPath(Path.of("database/schema.sql").toAbsolutePath()), "/tmp/schema.sql");
        try {
            var result = SQL.execInContainer("/opt/mssql-tools18/bin/sqlcmd", "-S", "localhost", "-U", "sa", "-P", SQL.getPassword(), "-C", "-b", "-i", "/tmp/schema.sql");
            if (result.getExitCode() != 0) throw new IllegalStateException("Esquema SQL aislado: " + result.getStdout() + result.getStderr());
        } catch (Exception e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    @DynamicPropertySource
    static void db(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> SQL.getJdbcUrl() + ";databaseName=DulceMielBD;encrypt=true;trustServerCertificate=true");
        registry.add("spring.datasource.username", SQL::getUsername);
        registry.add("spring.datasource.password", SQL::getPassword);
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired JwtService jwt;

    @BeforeEach void clean() {
        jdbc.update("DELETE FROM detalles_pedido");
        jdbc.update("DELETE FROM pedidos");
        jdbc.update("DELETE FROM carrito");
        jdbc.update("DELETE FROM productos");
        jdbc.update("DELETE FROM usuarios");
    }

    private int user() {
        jdbc.update("INSERT INTO usuarios(nombre,email,password,rol) VALUES (?,?,?,?)", "Cliente", "cliente@audit.co", "hash", "usuario");
        return jdbc.queryForObject("SELECT id FROM usuarios WHERE email=?", Integer.class, "cliente@audit.co");
    }

    private int product(int stock) {
        jdbc.update("INSERT INTO productos(nombre,precio,stock) VALUES (?,?,?)", "Torta", 10, stock);
        return jdbc.queryForObject("SELECT id FROM productos WHERE nombre=?", Integer.class, "Torta");
    }

    @Test void registroYLoginConPersistenciaReal() throws Exception {
        mvc.perform(post("/api/auth/register").contentType("application/json")
                .content("{\"nombre\":\"Ana\",\"email\":\"ana@audit.co\",\"password\":\"clave123\",\"passwordConfirm\":\"clave123\"}"))
                .andExpect(status().isCreated());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM usuarios WHERE email='ana@audit.co'", Integer.class));
        mvc.perform(post("/api/auth/login").contentType("application/json")
                .content("{\"email\":\"ana@audit.co\",\"password\":\"clave123\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test void clienteNoAccedeListadoAdministrativo() throws Exception {
        int id = user();
        mvc.perform(get("/api/pedidos/admin/todos").header("Authorization", "Bearer " + jwt.generateToken(id, "cliente@audit.co", "usuario")))
                .andExpect(status().isForbidden());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM pedidos", Integer.class));
    }

    @Test void pedidoCreaDetalleReduceStockYVaciaCarrito() throws Exception {
        int id = user();
        int product = product(5);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", id, product, 2, 10);
        String token = "Bearer " + jwt.generateToken(id, "cliente@audit.co", "usuario");
        mvc.perform(post("/api/pedidos").header("Authorization", token).contentType("application/json")
                .content("{\"contacto_nombre\":\"Ana\",\"contacto_telefono\":\"123456\",\"direccion_entrega\":\"Calle 1\",\"distrito\":\"Centro\"}"))
                .andExpect(status().isCreated());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM pedidos", Integer.class));
        assertEquals(2, jdbc.queryForObject("SELECT cantidad FROM detalles_pedido", Integer.class));
        assertEquals(3, jdbc.queryForObject("SELECT stock FROM productos WHERE id=?", Integer.class, product));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM carrito", Integer.class));
    }

    @Test void pedidoConTelefonoInvalidoNoCambiaDatos() throws Exception {
        int id = user();
        int product = product(5);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", id, product, 2, 10);
        mvc.perform(post("/api/pedidos").header("Authorization", "Bearer " + jwt.generateToken(id, "cliente@audit.co", "usuario"))
                .contentType("application/json")
                .content("{\"contacto_nombre\":\"Ana\",\"contacto_telefono\":\"12345\",\"direccion_entrega\":\"Calle 1\",\"distrito\":\"Centro\"}"))
                .andExpect(status().isBadRequest());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM pedidos", Integer.class));
        assertEquals(5, jdbc.queryForObject("SELECT stock FROM productos WHERE id=?", Integer.class, product));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM carrito", Integer.class));
    }

    @Test void carritoAgregarYRechazarCantidadSuperiorAlStock() throws Exception {
        int id = user();
        int product = product(5);
        String token = "Bearer " + jwt.generateToken(id, "cliente@audit.co", "usuario");
        mvc.perform(post("/api/carrito/agregar").header("Authorization", token).contentType("application/json")
                .content("{\"producto_id\":" + product + ",\"cantidad\":5}"))
                .andExpect(status().isCreated());
        assertEquals(5, jdbc.queryForObject("SELECT cantidad FROM carrito WHERE usuario_id=?", Integer.class, id));
        mvc.perform(post("/api/carrito/agregar").header("Authorization", token).contentType("application/json")
                .content("{\"producto_id\":" + product + ",\"cantidad\":6}"))
                .andExpect(status().isBadRequest());
        assertEquals(5, jdbc.queryForObject("SELECT cantidad FROM carrito WHERE usuario_id=?", Integer.class, id));
    }

    @Test void carritoRechazaCantidadCeroSinPersistirEnSqlServer() throws Exception {
        int id = user();
        int product = product(5);
        String token = "Bearer " + jwt.generateToken(id, "cliente@audit.co", "usuario");
        mvc.perform(post("/api/carrito/agregar").header("Authorization", token).contentType("application/json")
                        .content("{\"producto_id\":" + product + ",\"cantidad\":0}"))
                .andExpect(status().isBadRequest());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM carrito WHERE usuario_id=?", Integer.class, id));
    }

    @Test void administradorPuedeCrearProductoSinImagenYQuedaPersistido() throws Exception {
        jdbc.update("INSERT INTO usuarios(nombre,email,password,rol) VALUES (?,?,?,?)", "Admin", "admin@audit.co", "hash", "admin");
        int adminId = jdbc.queryForObject("SELECT id FROM usuarios WHERE email=?", Integer.class, "admin@audit.co");
        String token = "Bearer " + jwt.generateToken(adminId, "admin@audit.co", "admin");
        var result = mvc.perform(multipart("/api/productos").param("nombre", "Producto sin imagen")
                        .param("precio", "9.50").param("stock", "2").param("categoria", "QA")
                        .header("Authorization", token))
                .andExpect(status().isCreated()).andReturn();
        int productId = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(result.getResponse().getContentAsString()).path("productId").asInt();
        assertEquals("Producto sin imagen", jdbc.queryForObject("SELECT nombre FROM productos WHERE id=?", String.class, productId));
        assertEquals(1, jdbc.queryForObject("SELECT CASE WHEN imagen_data IS NULL THEN 1 ELSE 0 END FROM productos WHERE id=?", Integer.class, productId));
    }

    @Test void cantidadNegativaNoAlteraCarrito() throws Exception {
        int userId = user();
        int productId = product(5);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", userId, productId, 2, 10);
        int cartId = jdbc.queryForObject("SELECT id FROM carrito WHERE usuario_id=?", Integer.class, userId);
        String token = "Bearer " + jwt.generateToken(userId, "cliente@audit.co", "usuario");
        mvc.perform(post("/api/carrito/agregar").header("Authorization", token).contentType("application/json")
                .content("{\"producto_id\":" + productId + ",\"cantidad\":-1}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/carrito/actualizar").header("Authorization", token).contentType("application/json")
                .content("{\"carrito_id\":" + cartId + ",\"cantidad\":-1}"))
                .andExpect(status().isBadRequest());
        assertEquals(2, jdbc.queryForObject("SELECT cantidad FROM carrito WHERE id=?", Integer.class, cartId));
    }

    @Test void cantidadFraccionariaOFueraDeRangoNoAlteraCarrito() throws Exception {
        int userId = user();
        int productId = product(5);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", userId, productId, 2, 10);
        int cartId = jdbc.queryForObject("SELECT id FROM carrito WHERE usuario_id=?", Integer.class, userId);
        String token = "Bearer " + jwt.generateToken(userId, "cliente@audit.co", "usuario");
        for (String value : new String[]{"1.5", "2147483648"}) {
            mvc.perform(post("/api/carrito/agregar").header("Authorization", token).contentType("application/json")
                    .content("{\"producto_id\":" + productId + ",\"cantidad\":" + value + "}"))
                    .andExpect(status().isBadRequest());
            mvc.perform(put("/api/carrito/actualizar").header("Authorization", token).contentType("application/json")
                    .content("{\"carrito_id\":" + cartId + ",\"cantidad\":" + value + "}"))
                    .andExpect(status().isBadRequest());
        }
        assertEquals(2, jdbc.queryForObject("SELECT cantidad FROM carrito WHERE id=?", Integer.class, cartId));
    }

    @Test void comprasConcurrentesNoSobrevendenProducto() throws Exception {
        int firstId = user();
        jdbc.update("INSERT INTO usuarios(nombre,email,password,rol) VALUES (?,?,?,?)", "Otro", "otro@audit.co", "hash", "usuario");
        int secondId = jdbc.queryForObject("SELECT id FROM usuarios WHERE email=?", Integer.class, "otro@audit.co");
        int productId = product(1);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", firstId, productId, 1, 10);
        jdbc.update("INSERT INTO carrito(usuario_id,producto_id,cantidad,precio_unitario) VALUES (?,?,?,?)", secondId, productId, 1, 10);
        String body = "{\"contacto_nombre\":\"Ana\",\"contacto_telefono\":\"123456\",\"direccion_entrega\":\"Calle 1\",\"distrito\":\"Centro\"}";
        var pool = Executors.newFixedThreadPool(2);
        var ready = new CountDownLatch(2);
        var start = new CountDownLatch(1);
        try {
            var first = pool.submit(() -> {
                ready.countDown();
                start.await();
                return mvc.perform(post("/api/pedidos").header("Authorization", "Bearer " + jwt.generateToken(firstId, "cliente@audit.co", "usuario"))
                        .contentType("application/json").content(body)).andReturn().getResponse().getStatus();
            });
            var second = pool.submit(() -> {
                ready.countDown();
                start.await();
                return mvc.perform(post("/api/pedidos").header("Authorization", "Bearer " + jwt.generateToken(secondId, "otro@audit.co", "usuario"))
                        .contentType("application/json").content(body)).andReturn().getResponse().getStatus();
            });
            org.junit.jupiter.api.Assertions.assertTrue(ready.await(10, TimeUnit.SECONDS));
            start.countDown();
            int firstStatus = first.get(30, TimeUnit.SECONDS);
            int secondStatus = second.get(30, TimeUnit.SECONDS);
            assertEquals(1, (firstStatus == 201 ? 1 : 0) + (secondStatus == 201 ? 1 : 0));
            assertEquals(1, (firstStatus == 400 ? 1 : 0) + (secondStatus == 400 ? 1 : 0));
            assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM pedidos", Integer.class));
            assertEquals(1, jdbc.queryForObject("SELECT SUM(cantidad) FROM detalles_pedido", Integer.class));
            assertEquals(0, jdbc.queryForObject("SELECT stock FROM productos WHERE id=?", Integer.class, productId));
        } finally {
            start.countDown();
            pool.shutdownNow();
        }
    }

    @Test void productoRechazaNumerosInvalidosSinPersistir() throws Exception {
        jdbc.update("INSERT INTO usuarios(nombre,email,password,rol) VALUES (?,?,?,?)", "Admin", "admin@audit.co", "hash", "admin");
        int adminId = jdbc.queryForObject("SELECT id FROM usuarios WHERE email=?", Integer.class, "admin@audit.co");
        String token = "Bearer " + jwt.generateToken(adminId, "admin@audit.co", "admin");
        for (String price : new String[]{"abc", "NaN", "-1", "999999999", "1.234"}) {
            mvc.perform(multipart("/api/productos").param("nombre", "Inválido").param("precio", price)
                    .param("stock", "2").header("Authorization", token)).andExpect(status().isBadRequest());
        }
        for (String stock : new String[]{"abc", "-1", "1.5", "2147483648"}) {
            mvc.perform(multipart("/api/productos").param("nombre", "Inválido").param("precio", "9.50")
                    .param("stock", stock).header("Authorization", token)).andExpect(status().isBadRequest());
        }
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM productos", Integer.class));
    }

    @Test void registroRechazaContrasenasDistintasSinPersistir() throws Exception {
        mvc.perform(post("/api/auth/register").contentType("application/json")
                .content("{\"nombre\":\"Ana\",\"email\":\"ana@audit.co\",\"password\":\"clave123\",\"passwordConfirm\":\"otra123\"}"))
                .andExpect(status().isBadRequest());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM usuarios WHERE email=?", Integer.class, "ana@audit.co"));
    }
}
