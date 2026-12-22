const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Ana sayfa özet istatistikleri kişisel veri içermediği için herkese açıktır
router.get('/stats', appointmentController.getDashboardStats);

router.use(requireAuth);
router.get('/', appointmentController.listAppointments);
router.post('/', appointmentController.createAppointment);
router.put('/:id', appointmentController.updateAppointment);
router.patch('/:id/status', appointmentController.updateAppointmentStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
