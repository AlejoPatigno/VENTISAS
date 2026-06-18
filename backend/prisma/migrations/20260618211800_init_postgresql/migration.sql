CREATE TABLE "Reporte" (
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

CREATE TABLE "Evidencia" (
    "id" SERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "reporteId" INTEGER NOT NULL,

    CONSTRAINT "Evidencia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Reporte_numero_reporte_key" ON "Reporte"("numero_reporte");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

ALTER TABLE "Evidencia"
ADD CONSTRAINT "Evidencia_reporteId_fkey"
FOREIGN KEY ("reporteId") REFERENCES "Reporte"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
