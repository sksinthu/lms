const express = require('express');
const router = express.Router();
const { protect, trainerOnly } = require('../middleware/auth');

const {
    generateFeedback,
    generateQuiz,
    checkGrammar
} = require('../controllers/aiController');

// All routes require trainer authentication
router.use(protect, trainerOnly);

// AI Features
router.post('/generate-feedback', generateFeedback);
router.post('/generate-quiz', generateQuiz);
router.post('/check-grammar', checkGrammar);

module.exports = router;
