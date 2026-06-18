const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { generatePDF } = require('./utils/pdfGenerator');
const fs = require('fs');
const path = require('path');

async function runTest() {
  console.log('Testing PDF Generator for Venti S.A.S...');
  
  const dummyData = {
    id: 1,
    numero_reporte: 'VNT-999999',
    fecha: new Date(),
    cliente: 'Empresa Test S.A.',
    contacto_telefono: '300-1234567 - Contacto Test',
    nombre_asesor: 'Juan Perez',
    asesor_cargo: 'Ingeniero de Sistemas',
    direccion: 'Calle Falsa 123',
    ciudad: 'Bogotá',
    tipo_equipo: 'MINISPLIT',
    tipo_equipo_otro: null,
    capacidad_btu: '12000',
    ubicacion: 'Oficina Ppal',
    refrigerante: 'R-410A',
    tipo_mantenimiento: 'PREVENTIVO',
    marca_um: 'LG',
    modelo_um: 'LG-123',
    serie_um: 'S-UM-987',
    marca_uc: 'LG',
    modelo_uc: 'LG-C-123',
    serie_uc: 'S-UC-987',
    presion_alta: 120.5,
    presion_baja: 60.2,
    temperatura: 22.5,
    voltaje: 220,
    amperaje: 4.5,
    actividad_realizada: 'Limpieza General',
    actividad_otro: null,
    descripcion_actividad: 'Limpieza de filtros y serpentín. Verificación de presiones.',
    equipo_funciona: true,
    tiempo_respuesta: 5,
    atencion_colab: 4,
    presentacion_tec: 5,
    calidad_servicio: 5,
    tiempo_garantia: 4,
    servicio_post: 5,
    observaciones: 'Buen servicio, equipos operativos.',
    firma_entrega: null,
    firma_recibe: null,
    evidencias: []
};

  try {
    const dummyReporte = { ...dummyData };
    dummyReporte.logoUrl = 'https://dummyimage.com/150x50/002b5c/fff&text=VENTI+S.A.S';
    
    console.log('Generando PDF de prueba...');
    const pdfBuffer = await generatePDF(dummyReporte);
    
    const outputPath = path.join(__dirname, 'test_output.pdf');
    fs.writeFileSync(outputPath, pdfBuffer);
    
    console.log('PDF generado exitosamente en:', outputPath);
    process.exit(0);
  } catch (error) {
    console.error('Error al generar PDF:', error);
    process.exit(1);
  }
}

runTest();
