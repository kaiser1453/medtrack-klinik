const express = require('express');
const doctorController = require('../controllers/doctorController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', doctorController.listDoctors);

router.use(requireAuth);
router.post('/', doctorController.createDoctor);
router.put('/:id', doctorController.updateDoctor);
router.delete('/:id', doctorController.deleteDoctor);

module.exports = router;
