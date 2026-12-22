const path = require('path');
const express = require('express');

const { PORT, DEPARTMENTS, BLOOD_TYPES, APPOINTMENT_STATUSES } = require('./src/config/constants');
const { initializeDatabase } = require('./src/database/db');
const { optionalAuth, requireAuth } = require('./src/middleware/authMiddleware');
const { notFoundHandler, errorHandler } = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const doctorRoutes = require('./src/routes/doctorRoutes');
const patientRoutes = require('./src/routes/patientRoutes');
const appointmentRoutes = require('./src/routes/appointmentRoutes');
const noteRoutes = require('./src/routes/noteRoutes');
const feedbackRoutes = require('./src/routes/feedbackRoutes');

// Uygulama başlangıcında SQLite şemasını ve örnek başlangıç verilerini hazırla
initializeDatabase();

const app = express();

// Gövde ayrıştırma ve güvenlik başlıkları
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(optionalAuth);

// Ön yüz (HTML, CSS, JS) dosyalarını sun
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

// Sağlık kontrolü ve sabit listeler
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'MedTrack Klinik API',
    status: 'active',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/meta', (req, res) => {
  res.json({
    success: true,
    data: {
      departments: DEPARTMENTS,
      bloodTypes: BLOOD_TYPES,
      appointmentStatuses: APPOINTMENT_STATUSES
    }
  });
});

// REST API rotaları
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/patients', requireAuth, patientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/notes', requireAuth, noteRoutes);
app.use('/api/feedbacks', feedbackRoutes);

// Tanımsız API yolları için 404, diğer sayfa istekleri için ana sayfaya yönlendirme
app.use('/api', notFoundHandler);
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Merkezi hata yakalayıcı
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`MedTrack Klinik sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});
