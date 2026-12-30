const { Router } = require('express');
const { searchPolicies, aggregatePolicies } = require('../controllers/policyController');

const router = Router();

router.get('/search', searchPolicies);
router.get('/aggregate', aggregatePolicies);

module.exports = router;
