const router = require('express').Router();
const users = require('../controllers/userController');
const protect = require('../middlewares/protect');
const restrictTo = require('../middlewares/restrictTo');

router.get('/', protect, restrictTo('admin'), users.getAll);
router.patch('/:id/role', protect, restrictTo('admin'), users.updateRole);

module.exports = router;

