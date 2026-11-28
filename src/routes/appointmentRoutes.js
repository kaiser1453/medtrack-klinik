const express = require('express');
const appointmentController = require('../controllers/appointmentController');

const router = express.Router();

router.get('/stats', appointmentController.getDashboardStats);
router.get('/', appointmentController.listAppointments);
router.post('/', appointmentController.createAppointment);
router.put('/:id', appointmentController.updateAppointment);
router.patch('/:id/status', appointmentController.updateAppointmentStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
