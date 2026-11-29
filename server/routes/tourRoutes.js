const router = require('express').Router();
const tours = require('../controllers/tourController');
const protect = require('../middlewares/protect');
const restrictTo = require('../middlewares/restrictTo');

router.get('/stats', protect, restrictTo('admin'), tours.getStats);
router.get('/top-rated', tours.topRated, tours.getAll);
router.route('/').get(tours.getAll).post(protect, restrictTo('admin'), tours.create);
router.use('/:tourId/reviews', require('./reviewRoutes'));
router.route('/:id')
  .get(tours.getOne)
  .patch(protect, restrictTo('admin', 'guide'), tours.update)
  .delete(protect, restrictTo('admin'), tours.remove);

module.exports = router;

