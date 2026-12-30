const { Router } = require('express');
const uploadFile = require('../middlewares/uploadFile');
const { uploadPolicies } = require('../controllers/uploadController');

const router = Router();

router.post('/', uploadFile, uploadPolicies);

module.exports = router;
