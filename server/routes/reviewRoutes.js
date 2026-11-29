const router = require('express').Router({ mergeParams: true });
const reviews = require('../controllers/reviewController');
const protect = require('../middlewares/protect');
const restrictTo = require('../middlewares/restrictTo');

// The router is also mounted at /reviews. Only nested requests have a tour ID.
router.route('/')
  .get((req, res, next) => req.params.tourId ? reviews.getForTour(req, res, next) : next('route'))
  .post((req, res, next) => req.params.tourId ? next() : next('route'), protect, restrictTo('user'), reviews.create);

router.route('/:id')
  .patch((req, res, next) => req.params.tourId ? next('route') : next(), protect, reviews.checkOwner, reviews.update)
  .delete((req, res, next) => req.params.tourId ? next('route') : next(), protect, reviews.checkOwner, reviews.remove);

module.exports = router;
