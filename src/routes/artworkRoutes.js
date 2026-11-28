const express = require('express');
const router = express.Router();
const { getArtworks, createArtwork } = require('../controllers/artworkController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');

router.get('/', getArtworks);
router.post('/', authenticateApi, authorizeApi('seller', 'admin'), createArtwork);

module.exports = router;
