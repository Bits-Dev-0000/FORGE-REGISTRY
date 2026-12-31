const express = require('express');
const controller = require('../controllers/package.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { uploadArchive } = require('../middleware/upload.middleware');

const router = express.Router();

router.get('/', controller.listPackages);
router.post('/', authenticate, uploadArchive, controller.publishPackage);
router.get('/:name', controller.getPackage);
router.get('/:name/:version', controller.getVersion);
router.get('/:name/:version/download', controller.downloadVersion);
router.post('/:name/:version/yank', authenticate, controller.yankVersion);

module.exports = router;
