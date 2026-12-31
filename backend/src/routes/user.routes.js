const express = require('express');
const controller = require('../controllers/user.controller');

const router = express.Router();

router.get('/:username', controller.getUser);
router.get('/:username/packages', controller.getUserPackages);

module.exports = router;
