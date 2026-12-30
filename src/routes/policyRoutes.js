const { Router } = require('express');
const { searchPolicies } = require('../controllers/policyController');

const router = Router();

router.get('/search', searchPolicies);

module.exports = router;
