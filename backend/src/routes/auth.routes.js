const express = require('express');
const { rateLimit } = require('express-rate-limit');
const controller = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later' },
});

router.post('/register', authLimiter, controller.register);
router.post('/login', authLimiter, controller.login);

router.get('/me', authenticate, controller.me);
router.get('/tokens', authenticate, controller.listTokens);
router.post('/tokens', authenticate, controller.createToken);
router.delete('/tokens/:id', authenticate, controller.revokeToken);

module.exports = router;
