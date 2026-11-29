const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const auth = require('../controllers/authController');
const protect = require('../middlewares/protect');

const limitAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ status: 'fail', message: 'Too many attempts. Try again in 15 minutes.' }),
});

router.post('/register', limitAuth, auth.register);
router.post('/login', limitAuth, auth.login);
router.post('/refresh', auth.refresh);
router.post('/logout', protect, auth.logout);
router.get('/me', protect, auth.me);

module.exports = router;


