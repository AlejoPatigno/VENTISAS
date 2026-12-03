BEGIN;

CREATE SCHEMA venti_reports;
CREATE SCHEMA venti_private;
CREATE ROLE venti_reports_access NOLOGIN;
CREATE ROLE venti_auth_access NOLOGIN;
CREATE ROLE venti_auth_transfer NOLOGIN;
REVOKE ALL ON SCHEMA venti_reports, venti_private FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE venti_reports."Reporte" (
    "id" SERIAL NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "numero_reporte" TEXT NOT NULL,
    "cliente" TEXT NOT NULL,
    "contacto_telefono" TEXT,
    "nombre_asesor" TEXT,
    "asesor_cargo" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "ciudad" TEXT NOT NULL,
    "tipo_equipo" TEXT NOT NULL,
    "tipo_equipo_otro" TEXT,
    "capacidad_btu" TEXT NOT NULL,
    "ubicacion" TEXT,
    "refrigerante" TEXT NOT NULL,
    "tipo_mantenimiento" TEXT NOT NULL,
    "marca_um" TEXT,
    "modelo_um" TEXT,
    "serie_um" TEXT,
    "marca_uc" TEXT,
    "modelo_uc" TEXT,
    "serie_uc" TEXT,
    "presion_alta" DOUBLE PRECISION,
    "presion_baja" DOUBLE PRECISION,
    "temperatura" DOUBLE PRECISION,
    "voltaje" DOUBLE PRECISION,
    "amperaje" DOUBLE PRECISION,
    "actividad_realizada" TEXT,
    "actividad_otro" TEXT,
    "descripcion_actividad" TEXT NOT NULL,
    "equipo_funciona" BOOLEAN NOT NULL DEFAULT true,
    "tiempo_respuesta" INTEGER,
    "atencion_colab" INTEGER,
    "presentacion_tec" INTEGER,
    "calidad_servicio" INTEGER,
    "tiempo_garantia" INTEGER,
    "servicio_post" INTEGER,
    "observaciones" TEXT,
    "cliente_email" TEXT,
    "firma_entrega" TEXT,
    "firma_recibe" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reporte_pkey" PRIMARY KEY ("id")
);

CREATE TABLE venti_reports."Evidencia" (
    "id" SERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "reporteId" INTEGER NOT NULL,

    CONSTRAINT "Evidencia_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Reporte_numero_reporte_key" ON venti_reports."Reporte"("numero_reporte");

ALTER TABLE venti_reports."Evidencia"
ADD CONSTRAINT "Evidencia_reporteId_fkey"
FOREIGN KEY ("reporteId") REFERENCES venti_reports."Reporte"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE venti_private.users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true
);

REVOKE ALL ON ALL TABLES IN SCHEMA venti_reports, venti_private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA venti_reports FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE venti_reports."Reporte" ENABLE ROW LEVEL SECURITY;
ALTER TABLE venti_reports."Evidencia" ENABLE ROW LEVEL SECURITY;
ALTER TABLE venti_private.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY venti_report_select ON venti_reports."Reporte" FOR SELECT TO venti_reports_access USING (true);
CREATE POLICY venti_report_insert ON venti_reports."Reporte" FOR INSERT TO venti_reports_access WITH CHECK (true);
CREATE POLICY venti_evidence_select ON venti_reports."Evidencia" FOR SELECT TO venti_reports_access USING (true);
CREATE POLICY venti_evidence_insert ON venti_reports."Evidencia" FOR INSERT TO venti_reports_access WITH CHECK (true);
CREATE POLICY venti_auth_read ON venti_private.users FOR SELECT TO venti_auth_access USING (true);
CREATE POLICY venti_transfer_read ON venti_private.users FOR SELECT TO venti_auth_transfer USING (true);
CREATE POLICY venti_transfer_insert ON venti_private.users FOR INSERT TO venti_auth_transfer WITH CHECK (true);

GRANT USAGE ON SCHEMA venti_reports TO venti_reports_access;
GRANT SELECT, INSERT ON venti_reports."Reporte", venti_reports."Evidencia" TO venti_reports_access;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA venti_reports TO venti_reports_access;
GRANT USAGE ON SCHEMA venti_private TO venti_auth_access, venti_auth_transfer;
GRANT SELECT ON venti_private.users TO venti_auth_access;
GRANT SELECT (id, username), INSERT (id, username, password_hash, role, active) ON venti_private.users TO venti_auth_transfer;

COMMIT;
