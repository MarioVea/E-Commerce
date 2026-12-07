# Checklist de implementación — Requisitos funcionales y migraciones

**Fecha de creación:** 2026-12-01  
**Última actualización:** 2026-12-06  
**Estado general:** backend desplegado y frontend rediseñado completo (F01–F81 de `plan-frontend.md`). Implementación por RF en curso (RF-01 a RF-38 completados; RF-23 excluido).

**Leyenda:**

- `[x]` Completado
- `[ ]` Pendiente
- `[~]` En curso

---

## Fase 0 — Análisis y planificación

- [x] Leer `requisitos_funcionales.md` (RF-01 a RF-38).
- [x] Revisar las migraciones existentes en `supabase/migrations/`.
- [x] Identificar las tablas y columnas actuales.
- [x] Comparar cada requisito con la capacidad real de la base de datos.
- [x] Detectar requisitos soportados, parciales y no soportados.
- [x] Detectar el riesgo de las políticas RLS actuales.
- [x] Definir el alcance de la migración.
- [x] Excluir RF-23 (compra como invitado).
- [x] Confirmar soporte mediante formulario para usuarios registrados e invitados.
- [x] Confirmar que se mantienen los roles actuales (`cliente`/`administrador`).
- [x] Confirmar que el endurecimiento de RLS irá en una migración separada.
- [x] Confirmar RF-38 como descuento automático de inventario.
- [x] Definir el orden de implementación y despliegue.

---

## Fase 1 — Migración funcional

**Archivo creado:**

```text
supabase/migrations/20261201120000_agregar_requisitos_funcionales_faltantes.sql
```

### Catálogo y productos — RF-09, RF-10

- [x] Crear tabla `marca`.
- [x] Añadir `producto.id_marca` con FK `ON DELETE SET NULL`.
- [x] Crear índice `producto(activo, id_tipo)`.
- [x] Crear índice `producto_color(precio_venta)`.
- [x] Activar extensión `pg_trgm`.
- [x] Crear índice GIN para búsqueda por nombre y descripción.
- [x] Crear vista `vw_producto_popularidad`.

### Reseñas y lista de deseos — RF-12, RF-13, RF-14

- [x] Crear tabla `resena`.
- [x] Añadir restricción de calificación entre 1 y 5.
- [x] Añadir unicidad por producto y usuario.
- [x] Crear tabla `lista_deseos`.
- [x] Crear índices por producto y usuario.

### Direcciones, envío y pago — RF-19, RF-20, RF-21

- [x] Crear tabla `direccion`.
- [x] Añadir índice único parcial para una dirección predeterminada por usuario.
- [x] Crear tabla `metodo_envio`.
- [x] Crear tabla `metodo_pago`.
- [x] Añadir `venta.id_direccion_envio`.
- [x] Añadir snapshot de dirección de envío a `venta`.
- [x] Añadir `venta.id_metodo_envio` y `venta.costo_envio`.
- [x] Añadir `venta.id_metodo_pago`.
- [x] Añadir `venta.transportista` y `venta.numero_guia`.

### Cupones y promociones — RF-18, RF-34

- [x] Crear tabla `cupon`.
- [x] Crear tabla `promocion`.
- [x] Crear tabla `promocion_producto`.
- [x] Crear tabla `cupon_uso`.
- [x] Añadir `venta.id_cupon`, `venta.id_promocion` y `venta.descuento`.

### Devoluciones y reembolsos — RF-26

- [x] Crear tabla `solicitud_devolucion`.
- [x] Crear tabla `devolucion_detalle`.
- [x] Definir estados: `pendiente`, `aprobada`, `rechazada`, `recibida`, `reembolsada`.
- [x] Añadir índices por venta, usuario y estado.

### Historial de estados — RF-24, RF-32

- [x] Crear tabla `venta_estado_historial`.
- [x] Crear trigger de registro de cambios de estado.
- [x] Rellenar el historial de pedidos existentes.
- [x] Crear índice por venta y fecha.

### Formulario de soporte — RF-27

- [x] Crear tabla `solicitud_soporte`.
- [x] Permitir `id_usuario` nullable para invitados.
- [x] Exigir nombre y correo de contacto.
- [x] Añadir restricción para solicitudes sin usuario.
- [x] Definir estados: `nuevo`, `en_revision`, `respondido`, `cerrado`.
- [x] Crear índices por usuario, venta, estado y fecha.

### Totales, impuestos y envío — RF-37

- [x] Añadir `venta.subtotal`.
- [x] Añadir `venta.impuestos`.
- [x] Añadir `venta.descuento`.
- [x] Añadir `venta.costo_envio`.
- [x] Crear tabla `configuracion_impuesto`.
- [x] Ajustar `fn_venta_total` para incluir impuestos, envío y descuento.
- [x] Crear trigger de recálculo del total.
- [x] Rellenar pedidos existentes con valores por defecto.
- [x] Resolver impuesto activo por país/región con respaldo al impuesto general.
- [x] Calcular impuestos sobre el subtotal con descuento aplicado.
- [x] Incluir impuestos, descuento, envío y total en la confirmación del pedido.
- [x] Exponer cotización previa del pedido con desglose de totales.

### RF-38 — Descuento automático de inventario

- [x] Crear función `fn_ajustar_stock_variante`.
- [x] Implementar bloqueo `FOR UPDATE` para evitar condiciones de carrera.
- [x] Crear trigger `fn_venta_detalle_stock` para INSERT.
- [x] Crear trigger `fn_venta_detalle_stock` para DELETE.
- [x] Crear trigger `fn_venta_detalle_stock` para UPDATE de cantidad o variante.
- [x] Ignorar detalles con `id_producto_color = NULL`.
- [x] Evitar descuentos en ventas canceladas o devueltas.
- [x] Evitar doble reposición al borrar detalles de ventas ya canceladas.
- [x] Crear trigger `fn_venta_estado_stock` para cancelaciones y devoluciones.
- [x] Reponer stock al pasar a `Cancelada` o `Devuelta`.
- [x] Volver a descontar si el pedido sale de esos estados.
- [x] Lanzar excepción y revertir la transacción si no hay stock suficiente.
- [x] Confirmar que el backend no ajusta stock manualmente en pedidos, cancelaciones ni devoluciones.
- [x] Traducir el error de stock insuficiente del trigger a un mensaje en español y código `409`.

### Reportes — RF-35

- [x] Crear vista `vw_ventas_diarias`.
- [x] Crear vista `vw_ventas_por_estado`.
- [x] Crear vista `vw_productos_mas_vendidos`.
- [x] Crear vista `vw_resumen_ventas`.

### RLS básico de tablas nuevas

- [x] Habilitar RLS en todas las tablas nuevas.
- [x] Crear políticas básicas de lectura y escritura.
- [x] Crear políticas de propietario para direcciones, deseos y soporte.
- [x] Crear políticas de autor para reseñas.
- [x] Crear políticas de administrador para catálogos y configuraciones.

---

## Fase 2 — Migración de endurecimiento de RLS

**Archivo creado:**

```text
supabase/migrations/20261201130000_endurecer_politicas_rls.sql
```

- [x] Crear función `public.is_admin()`.
- [x] Reemplazar políticas `escritura_autenticada_*`.
- [x] Restringir escritura de catálogos a administradores.
- [x] Mantener lectura pública de catálogos y productos activos.
- [x] Restringir `usuario` al propio perfil.
- [x] Restringir `venta` y `venta_detalle` a los pedidos del propietario.
- [x] Restringir direcciones, deseos, devoluciones y soporte al propietario.
- [x] Permitir lectura pública solo de reseñas aprobadas.
- [x] Revocar escritura directa a `anon`.
- [x] Verificar que el backend sigue funcionando con `service_role`.

---

## Fase 3 — Cambios en backend

- [x] Eliminar `decrementStock` de `createOrder`.
- [x] Eliminar `incrementStock` de `cancelOrder`.
- [x] Eliminar `incrementStock` de `returnOrder`.
- [x] Eliminar la reposición manual de `updateOrderStatus`.
- [x] Mantener la validación previa de stock en `createOrder`.
- [ ] Crear endpoints de direcciones.
- [ ] Crear endpoints de métodos de envío y pago.
- [ ] Crear endpoint público `POST /support`.
- [ ] Asociar usuario autenticado a la solicitud de soporte.
- [ ] Exigir nombre y correo a invitados.
- [ ] Crear endpoints de reseñas.
- [ ] Crear endpoints de lista de deseos.
- [ ] Crear endpoints de cupones y promociones.
- [ ] Crear endpoints de devoluciones y reembolsos.
- [ ] Crear endpoints de reportes.
- [ ] Actualizar validadores y tipos TypeScript.

---

## Fase 3.1 — Implementación backend por requisito

- [x] **RF-01** Registro de cliente: validación de datos personales, correo normalizado, contraseña mínima, fecha válida y respuestas de error en español.
- [x] **RF-02** Inicio de sesión: correo normalizado, credenciales inválidas, cuenta deshabilitada, límite de intentos y recuperación del perfil en español.
- [x] **RF-03** Recuperación de contraseña: solicitud de enlace por correo y restablecimiento con sesión de recuperación, con mensajes en español y URL de retorno configurable.
- [x] **RF-04** Edición del perfil: endpoint protegido `PATCH /account/profile`, validación de nombres, apellidos y fecha de nacimiento, con recálculo de edad y mensajes en español.
- [x] **RF-05** Gestión de direcciones: listado, alta, edición, eliminación lógica y dirección predeterminada, con validación de datos y aislamiento por usuario.
- [x] **RF-06** Historial de pedidos: listado cronológico con detalle, estado, totales, envío, pago y filtro opcional por estado.
- [x] **RF-07** Catálogo por categorías: listado y detalle de categorías con conteo de productos activos, filtro de productos por `id_tipo` y validación de parámetros.
- [x] **RF-08** Búsqueda por nombre: término normalizado y seguro, búsqueda insensible a mayúsculas por nombre y descripción, límite de longitud y resultados vacíos ante términos inválidos.
- [x] **RF-09** Filtros de productos: marca, rango de precio, color, talla y disponibilidad; listado público de marcas con conteo de productos.
- [x] **RF-10** Ordenamiento de productos: precio ascendente/descendente, novedad, nombre y popularidad, con whitelist de criterios y compatibilidad con filtros.
- [x] **RF-11** Detalle de producto: descripción, marca, categoría, galería, rango de precios, stock total, disponibilidad y stock por variante; solo productos activos para clientes.
- [x] **RF-12** Lectura de reseñas: listado público de reseñas aprobadas con autor abreviado, resumen de calificación promedio y total integrado en el detalle del producto.
- [x] **RF-13** Escritura de reseñas: creación autenticada con calificación de 1 a 5 y comentario opcional, edición y eliminación de la reseña propia, y control de una reseña por producto y usuario.
- [x] **RF-14** Lista de deseos: consultar, agregar (idempotente) y eliminar productos, con detalle completo del producto y fecha de agregado.
- [x] **RF-15** Agregar al carrito: implementado en el `CartContext` del frontend con persistencia en `localStorage`, límite por stock y validación de disponibilidad y existencias al confirmar el checkout.
- [x] **RF-16** Quitar del carrito: `removeItem` elimina la variante del carrito local y el cambio se persiste; el backend rechaza carritos vacíos o variantes no disponibles.
- [x] **RF-17** Cambiar cantidad en el carrito: `updateQuantity` limita la cantidad entre 1 y el stock disponible, elimina la línea al llegar a cero y el checkout revalida cantidades y existencias.
- [x] **RF-18** Cupones: validación pública de código, cálculo de descuento porcentual o fijo, monto mínimo, vigencia, usos máximos y alcance por producto o categoría; aplicación del cupón al pedido con registro de uso y actualización de contadores.
- [x] **RF-19** Dirección de envío en checkout: selección de dirección propia activa, uso automático de la predeterminada y snapshot de destinatario, teléfono, dirección, ciudad, provincia, código postal y país en la venta.
- [x] **RF-20** Método de envío en checkout: listado público de métodos activos, selección del método en el pedido, validación de disponibilidad y suma del costo de envío al total.
- [x] **RF-21** Método de pago en checkout: listado público de métodos activos, selección validada del método y registro en la venta.
- [x] **RF-22** Confirmación de compra: respuesta con mensaje, número de pedido, fecha de confirmación, resumen de artículos y totales, y detalle completo del pedido con envío, pago y cupón.
- [x] **RF-24** Rastreo de pedido: endpoint de seguimiento con número de pedido, estado actual, fechas, transportista, guía e historial de estados ordenado cronológicamente; el historial también se incluye en el detalle del pedido.
- [x] **RF-25** Cancelación de pedido: solo pedidos `Pendiente` o `Pagada`, validación de propiedad, mensajes claros por estado, control de concurrencia y reposición de stock automática por trigger.
- [x] **RF-26** Devoluciones y reembolsos: solicitud por pedido entregado con motivo, detalle por producto, cantidades y monto calculado; listado de solicitudes del cliente y control de solicitudes activas duplicadas.
- [x] **RF-27** Soporte a clientes: formulario público de contacto con nombre, correo, asunto, mensaje y pedido opcional; asociación automática al usuario autenticado, listado de solicitudes propias con filtro por estado y gestión administrativa con respuesta y cambio de estado.
- [x] **RF-28** Administración de productos: listado administrativo con búsqueda, filtros por categoría, marca, precio, color, talla, disponibilidad y estado, ordenamiento y paginación; alta, edición, cambio de imagen y baja lógica con validaciones y mensajes en español.
- [x] **RF-29** Administración de tipos de producto: listado alfabético, alta, edición y eliminación con validación de nombre, IDs validados, mensajes en español y bloqueo de borrado cuando el tipo tiene productos asociados.
- [x] **RF-30** Administración de inventario: listado con datos de producto, color y talla, indicadores de bajo mínimo y agotado, filtros por producto, proveedor y búsqueda, paginación y ajuste validado de stock y mínimo.
- [x] **RF-31** Administración de pedidos: listado con búsqueda por número, cliente o destinatario, filtros por estado, usuario, método de pago y rango de fechas, paginación y detalle completo con cliente, totales, envío, pago, cupón, historial y líneas del pedido.
- [x] **RF-32** Cambio de estado de pedido: máquina de estados con transiciones permitidas, rechazo de saltos inválidos y estados repetidos, control de concurrencia, fechas automáticas por estado y registro opcional de transportista y número de guía al enviar.
- [x] **RF-33** Administración de clientes: listado de clientes con correo, estado, total de compras, total gastado, ticket promedio, última compra, cancelaciones y devoluciones; búsqueda por nombre o correo, filtros por estado y rango de fechas, y paginación.
- [x] **RF-34** Cupones y promociones: CRUD administrativo de cupones con código normalizado, alcance por producto o categoría, vigencia, mínimo de compra y usos máximos; CRUD de promociones con productos asociados; baja lógica, validaciones y listados con búsqueda, filtro por estado y paginación.
- [x] **RF-35** Reportes de ventas: resumen con ventas válidas, canceladas, devueltas, ingresos brutos/netos y ticket promedio; reporte por día y por estado; productos más vendidos con unidades, ingresos y pedidos; filtros por rango de fechas y estado.
- [x] **RF-36** Administración de usuarios y roles: listado con rol, estado activo, búsqueda y filtros por tipo y estado, paginación; alta y edición de usuarios con rol y estado, validación de IDs y protección para no quitarte el rol, no desactivar tu cuenta y no dejar el sistema sin administradores activos.
- [x] **RF-37** Cálculo de totales, impuestos y envío: cotización previa del pedido con subtotal, descuento, base de impuesto, IVA resuelto por país/región, costo de envío y total; cálculo aplicado al crear pedidos y desglose incluido en la confirmación.
- [x] **RF-38** Descuento automático de inventario: triggers transaccionales para descontar al insertar líneas, reponer al cancelar o devolver, volver a descontar al reactivar y rechazar ventas sin stock suficiente; el backend delega el ajuste a la base de datos y devuelve un mensaje claro en español.

---

## Fase 4 — Cambios en frontend

Rediseño completo según `plan-frontend.md` (F01–F81). Detalle de commits por RF en la tabla del plan.

- [x] Pantalla de direcciones en el perfil.
- [x] Selector de dirección en el checkout.
- [x] Selector de método de envío.
- [x] Selector de método de pago.
- [x] Campo de cupón en el checkout.
- [x] Formulario público de soporte.
- [x] Formulario de reseñas en detalle de producto.
- [x] Botón de lista de deseos.
- [x] Pantalla de solicitud de devolución.
- [x] Panel de administración para cupones y promociones.
- [x] Panel de administración para solicitudes de soporte.
- [x] Panel de administración para devoluciones.
- [x] Dashboard de reportes.

### Calidad frontend (Fase F7)

- [x] F76 — Responsive revisado en 375/768/1280 para tienda y administración.
- [x] F77 — Foco, labels, contraste y navegación por teclado revisados.
- [x] F78 — Estados vacíos y de error completados en todas las pantallas.
- [x] F79 — Imágenes con carga diferida, esqueleto y respaldo visual (`SmartImage`).
- [x] F80 — `npm run verify` (typecheck + build) sin errores ni advertencias de tamaño.
- [x] F81 — Checklist y guía visual actualizadas.

---

## Guía visual

### Paleta cálida

| Token | Valor | Uso |
|-------|-------|-----|
| `canvas` | `#FAF7F2` | Fondo principal |
| `ink` | `#1B1B1B` | Texto y titulares |
| `primary` | `#E8552D` | CTA y acentos |
| `primary-dark` | `#B8431F` | Hover y estados activos |
| `sand` | `#EDE3D6` | Superficies suaves y placeholders |
| `olive` | `#3F4A3C` | Secundario y señales de confianza |
| `cream` | `#FFFDF9` | Tarjetas y superficies elevadas |
| `success` | `#2F7D5B` | Confirmaciones |
| `warning` | `#C98A1B` | Avisos |
| `danger` | `#B3261E` | Errores y acciones destructivas |

### Tipografía y tono

- Títulos: **Space Grotesk** (`font-display`).
- Cuerpo: **Inter** (`font-sans`).
- Diseño editorial urbano, mobile-first, con titulares grandes y texto legible.
- Todo el texto de interfaz, validaciones y mensajes debe estar en español.

### Componentes base

- Primitivas en `frontend/src/components/ui`: `Button`, `IconButton`, `Field`, `Input`, `Select`, `Textarea`, `Checkbox`, `Radio`, `Card`, `Badge`, `Price`, `Rating`, `Avatar`, `Modal`, `Drawer`, `ConfirmDialog`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `Pagination`, `Tabs`, `Breadcrumbs`, `Stepper`.
- Imágenes con `SmartImage`: `loading="lazy"` y `decoding="async"` por defecto, `priority` para hero y galería principal, esqueleto mientras carga y respaldo visual si la URL falta o falla.
- Layouts: `StorefrontShell`, `AdminShell`, `CheckoutShell` y `AccountLayout`.
- Clases compuestas con el helper `cn()` (`frontend/src/utils/cn.ts`).

### Accesibilidad y responsive

- Puntos de quiebre revisados: móvil 375 px, tablet 768 px y escritorio 1280 px.
- Foco visible, labels asociados, contraste suficiente y navegación por teclado.
- Imágenes decorativas con `alt=""`; imágenes informativas con texto alternativo descriptivo.
- Se conserva el modo oscuro adaptado a la paleta cálida.

### Criterios de compra

- El carrito es navegable sin sesión; el checkout exige cuenta.
- RF-23 no aparece en la interfaz.
- Cada pantalla muestra estados de carga, vacío y error.

---

## Fase 5 — Pruebas

- [x] Ejecutar `supabase db reset` en local.
- [x] Probar creación de dirección.
- [ ] Probar snapshot de dirección en pedido.
- [ ] Probar cupón y uso único.
- [ ] Probar reseña con calificación inválida.
- [x] Probar lista de deseos.
- [x] Probar solicitud de devolución parcial.
- [ ] Probar formulario de soporte como registrado.
- [x] Probar formulario de soporte como invitado.
- [x] Probar descuento automático de stock.
- [x] Probar cancelación y reposición de stock.
- [x] Probar devolución sin doble reposición.
- [x] Probar venta sin stock suficiente.
- [x] Probar historial de estados.
- [x] Probar recálculo de totales con impuestos y envío.
- [x] Validar políticas RLS con usuario propietario y usuario ajeno.
- [ ] Regenerar tipos TypeScript de Supabase.
- [x] Ejecutar `npm run typecheck` en backend.
- [x] Ejecutar `npm run typecheck` en frontend.
- [x] Ejecutar `npm run build` en frontend sin errores.
- [x] Ejecutar `npm run verify` (typecheck + build) en frontend.
- [x] Ejecutar `supabase db lint` sin errores.

---

## Fase 6 — Despliegue

- [x] Revisar `supabase db diff` contra la base remota.
- [x] Confirmado con el usuario: no se requieren respaldos de la base de datos.
- [x] Desplegar backend sin ajustes manuales de inventario.
- [x] Aplicar migración funcional.
- [x] Aplicar migración de RLS.
- [x] Confirmar que las migraciones aparecen aplicadas en remoto.
- [x] Verificar salud del backend y catálogos nuevos en producción.
- [ ] Verificar creación de pedido en producción.
- [ ] Verificar cancelación y devolución en producción.
- [ ] Verificar formulario de soporte en producción.

---

## Trabajo previo completado en el repositorio

Estas tareas ya estaban terminadas antes de la migración:

- [x] Filtros por cliente, producto y fecha en pedidos, devoluciones y cancelaciones.
- [x] Componente compartido `OrderFilters`.
- [x] Contenedor con scroll en pedidos, devoluciones y cancelaciones.
- [x] Botón para limpiar filtros en productos.
- [x] Frontend de desarrollo movido al puerto `5152`.
- [x] Docker del frontend movido al puerto `8081`.
- [x] Actualización de CORS y documentación de puertos.
- [x] Commit `8416b1a` con los cambios anteriores.

---

## Notas de la implementación

- Se corrigió `supabase/seed.sql` para crear la talla y los colores base si no existen, permitiendo `supabase db reset` en local.
- Las migraciones se aplicaron en local con Supabase CLI.
- Se probaron los triggers de inventario, el historial de estados, los totales y las políticas RLS.
- El backend ya no ajusta el inventario manualmente; lo hacen los triggers de la base de datos.
- El backend actualizado se desplegó en el contenedor `ecommerce-backend` antes de aplicar las migraciones, evitando el doble descuento de inventario.
- Las dos migraciones se aplicaron a la base remota (proyecto `uetoeesorjhtdwjpilxt`) y `supabase migration list --remote` las reporta aplicadas.
- `supabase db lint --remote` no reportó errores.
- Los catálogos nuevos (`metodo_envio`, `metodo_pago`, `configuracion_impuesto`, `marca`) responden correctamente en producción y `GET /products` devuelve `200`.
- No se requieren respaldos de la base de datos por indicación del usuario.
- Pendiente: pruebas funcionales en producción de creación de pedido, cancelación, devolución y soporte.
- El frontend completó las fases F0–F7 de `plan-frontend.md` (F01–F81), con commits en español por cada RF.
- Las imágenes se unificaron en el componente `SmartImage`, con carga diferida, prioridad para hero/galería y respaldo ante errores.
- El build del frontend se divide en chunks de proveedor (`react`, `data`, `icons`) y se valida con `npm run verify`.
