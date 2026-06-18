const express = require('express');
const router = express.Router();
const { PrismaClient } = require('../prisma-client');
const prisma = new PrismaClient();
const multer = require('multer');
const jwt = require('jsonwebtoken');
const { sendSatisfactionSurvey } = require('../utils/emailSender');
const JWT_SECRET = process.env.JWT_SECRET || 'venti-sas-secret-key-2024';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024)
  }
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  jwt.verify(token, JWT_SECRET, (error, user) => {
    if (error) {
      return res.status(403).json({ error: 'Token invalido o expirado' });
    }
    req.user = user;
    next();
  });
}

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const reportes = await prisma.reporte.findMany({
      include: { evidencias: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(reportes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const reporte = await prisma.reporte.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { evidencias: true }
    });
    if (!reporte) return res.status(404).json({ error: 'Not found' });
    res.json(reporte);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const data = req.body;
    
    if (!data.numero_reporte) {
      data.numero_reporte = 'VNT-' + Date.now().toString().slice(-6);
    }
    const { evidencias, ...reporteData } = data;

    const reporte = await prisma.reporte.create({
      data: {
        ...reporteData,
        evidencias: {
          create: evidencias || [] 
        }
      },
      include: { evidencias: true }
    });
    
    // Send satisfaction survey email asynchronously
    if (reporte.cliente_email) {
      sendSatisfactionSurvey(reporte).catch(err => console.error('Delayed email error:', err));
    }

    res.status(201).json(reporte);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image provided' });
    }
    const imageUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    res.json({ url: imageUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const { generatePDF } = require('../utils/pdfGenerator');

router.get('/:id/pdf', async (req, res) => {
  try {
    const reporte = await prisma.reporte.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { evidencias: true }
    });
    
    if (!reporte) return res.status(404).json({ error: 'Not found' });

    reporte.logoUrl = 'https://dummyimage.com/150x50/002b5c/fff&text=VENTI+S.A.S';

    const pdfBuffer = await generatePDF(reporte);

    if (reporte.evidencias?.some(ev => ev.url.startsWith('data:'))) {
      await prisma.evidencia.deleteMany({
        where: { reporteId: reporte.id }
      });
    }

    const cleanStr = (str) => (str || '').replace(/[^a-zA-Z0-9-_ ]/g, '').trim().replace(/\s+/g, '_');
    const clienteName = cleanStr(reporte.cliente) || 'Cliente';
    const asesorName = cleanStr(reporte.nombre_asesor) || 'Asesor';
    const fileName = `${clienteName}_Reporte_${reporte.numero_reporte}_${asesorName}.pdf`;

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': pdfBuffer.length
    });
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
