const express = require('express');
const router = express.Router();
const {
    getArtworks,
    getMyArtworks,
    getArtworkById,
    createArtwork,
    updateArtwork,
    deleteArtwork
} = require('../controllers/artworkController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');
const { uploadArtworkImage } = require('../config/upload');

router.get('/', getArtworks);
router.get('/mine', authenticateApi, authorizeApi('seller', 'admin'), getMyArtworks);
router.get('/:id', getArtworkById);
router.post('/', authenticateApi, authorizeApi('seller', 'admin'), uploadArtworkImage.single('image'), createArtwork);
router.put('/:id', authenticateApi, authorizeApi('seller', 'admin'), uploadArtworkImage.single('image'), updateArtwork);
router.delete('/:id', authenticateApi, authorizeApi('seller', 'admin'), deleteArtwork);

module.exports = router;
