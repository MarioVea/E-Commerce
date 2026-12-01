-- ============================================================================
-- Endurecimiento de RLS y permisos.
--
-- Se mantiene el modelo actual de roles (cliente / administrador), pero se
-- elimina la escritura abierta para cualquier usuario autenticado.
--
-- Esta migración debe aplicarse DESPUÉS de
-- 20261201120000_agregar_requisitos_funcionales_faltantes.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helpers de autorización
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select exists (
    select 1
    from public.usuario u
    join public.tipo_usuario t on t.id_tipo_usuario = u.tipo_usuario
    where u.auth_id = auth.uid()
      and lower(t.nombre_tipo_usuario) like '%admin%'
  );
$function$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.current_usuario_id() from public;
grant execute on function public.current_usuario_id() to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Catálogos existentes: escritura solo para administradores
-- ----------------------------------------------------------------------------

do $$
declare
  v_table text;
  v_tables text[] := array[
    'color',
    'estado_usuario',
    'estado_venta',
    'historial_precios',
    'inventario',
    'producto',
    'producto_color',
    'producto_talla',
    'proveedor',
    'talla',
    'tipo_producto',
    'tipo_usuario'
  ];
begin
  foreach v_table in array v_tables loop
    execute format('drop policy if exists %I on public.%I',
      'escritura_autenticada_' || v_table, v_table);
    execute format('drop policy if exists %I on public.%I',
      'admin_escribe_' || v_table, v_table);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      'admin_escribe_' || v_table, v_table
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 3. Usuarios
-- ----------------------------------------------------------------------------

drop policy if exists "usuario_ve_su_perfil" on public.usuario;
create policy "usuario_ve_su_perfil"
  on public.usuario for select to authenticated
  using (auth_id = auth.uid());

drop policy if exists "usuario_actualiza_su_perfil" on public.usuario;
create policy "usuario_actualiza_su_perfil"
  on public.usuario for update to authenticated
  using (auth_id = auth.uid() or public.is_admin())
  with check (auth_id = auth.uid() or public.is_admin());

drop policy if exists "admin_gestiona_usuarios" on public.usuario;
create policy "admin_gestiona_usuarios"
  on public.usuario for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Ventas
-- ----------------------------------------------------------------------------

-- La política de lectura del propietario se conserva. Se añade administración.
drop policy if exists "admin_gestiona_ventas" on public.venta;
create policy "admin_gestiona_ventas"
  on public.venta for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_venta_detalle" on public.venta_detalle;
create policy "admin_gestiona_venta_detalle"
  on public.venta_detalle for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Administración de tablas nuevas
-- ----------------------------------------------------------------------------

drop policy if exists "admin_gestiona_marca" on public.marca;
create policy "admin_gestiona_marca"
  on public.marca for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_resenas" on public.resena;
create policy "admin_gestiona_resenas"
  on public.resena for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_lista_deseos" on public.lista_deseos;
create policy "admin_gestiona_lista_deseos"
  on public.lista_deseos for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_direcciones" on public.direccion;
create policy "admin_gestiona_direcciones"
  on public.direccion for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_metodos_envio" on public.metodo_envio;
create policy "admin_gestiona_metodos_envio"
  on public.metodo_envio for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_metodos_pago" on public.metodo_pago;
create policy "admin_gestiona_metodos_pago"
  on public.metodo_pago for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_cupones" on public.cupon;
create policy "admin_gestiona_cupones"
  on public.cupon for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_promociones" on public.promocion;
create policy "admin_gestiona_promociones"
  on public.promocion for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_promocion_producto" on public.promocion_producto;
create policy "admin_gestiona_promocion_producto"
  on public.promocion_producto for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_cupon_uso" on public.cupon_uso;
create policy "admin_gestiona_cupon_uso"
  on public.cupon_uso for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_devoluciones" on public.solicitud_devolucion;
create policy "admin_gestiona_devoluciones"
  on public.solicitud_devolucion for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_devolucion_detalle" on public.devolucion_detalle;
create policy "admin_gestiona_devolucion_detalle"
  on public.devolucion_detalle for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_historial_ventas" on public.venta_estado_historial;
create policy "admin_gestiona_historial_ventas"
  on public.venta_estado_historial for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_soporte" on public.solicitud_soporte;
create policy "admin_gestiona_soporte"
  on public.solicitud_soporte for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_gestiona_impuestos" on public.configuracion_impuesto;
create policy "admin_gestiona_impuestos"
  on public.configuracion_impuesto for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Permisos de escritura directa
-- ----------------------------------------------------------------------------

-- Los usuarios anónimos no deben escribir directamente en el esquema público.
revoke insert, update, delete, truncate on all tables in schema public from anon;

-- Los usuarios autenticados conservan los grants, pero RLS limita las filas.
revoke truncate on all tables in schema public from authenticated;

-- Reportes: solo el backend con service_role debe consultarlos.
alter view public.vw_producto_popularidad set (security_invoker = true);
alter view public.vw_ventas_diarias set (security_invoker = true);
alter view public.vw_ventas_por_estado set (security_invoker = true);
alter view public.vw_productos_mas_vendidos set (security_invoker = true);
alter view public.vw_resumen_ventas set (security_invoker = true);

revoke all on public.vw_producto_popularidad from anon, authenticated;
revoke all on public.vw_ventas_diarias from anon, authenticated;
revoke all on public.vw_ventas_por_estado from anon, authenticated;
revoke all on public.vw_productos_mas_vendidos from anon, authenticated;
revoke all on public.vw_resumen_ventas from anon, authenticated;

grant select on public.vw_producto_popularidad to service_role;
grant select on public.vw_ventas_diarias to service_role;
grant select on public.vw_ventas_por_estado to service_role;
grant select on public.vw_productos_mas_vendidos to service_role;
grant select on public.vw_resumen_ventas to service_role;

-- ----------------------------------------------------------------------------
-- 7. Funciones internas
-- ----------------------------------------------------------------------------

-- Las funciones de triggers y ajuste de inventario no deben poder invocarse
-- directamente desde el cliente. El backend las ejecuta con service_role.
revoke all on function public.fn_historial_precios() from public, anon, authenticated;
revoke all on function public.fn_venta_detalle_subtotal() from public, anon, authenticated;
revoke all on function public.fn_venta_total() from public, anon, authenticated;
revoke all on function public.fn_venta_recalcular_total() from public, anon, authenticated;
revoke all on function public.fn_registrar_historial_estado_venta() from public, anon, authenticated;
revoke all on function public.fn_ajustar_stock_variante(integer, integer) from public, anon, authenticated;
revoke all on function public.fn_venta_detalle_stock() from public, anon, authenticated;
revoke all on function public.fn_venta_estado_stock() from public, anon, authenticated;

grant execute on function public.fn_historial_precios() to service_role;
grant execute on function public.fn_venta_detalle_subtotal() to service_role;
grant execute on function public.fn_venta_total() to service_role;
grant execute on function public.fn_venta_recalcular_total() to service_role;
grant execute on function public.fn_registrar_historial_estado_venta() to service_role;
grant execute on function public.fn_ajustar_stock_variante(integer, integer) to service_role;
grant execute on function public.fn_venta_detalle_stock() to service_role;
grant execute on function public.fn_venta_estado_stock() to service_role;
