const express = require('express');
const feedbackController = require('../controllers/feedbackController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// İletişim / görüş gönderme formu herkes tarafından kullanılabilir
router.post('/', feedbackController.createFeedback);

router.use(requireAuth);
router.get('/', feedbackController.listFeedbacks);
router.patch('/:id/status', feedbackController.updateFeedbackStatus);
router.delete('/:id', feedbackController.deleteFeedback);

module.exports = router;
