const express = require('express');
const router = express.Router();
const {
    getArtworks,
    getMyArtworks,
    getArtworkById,
    createArtwork,
    updateArtwork,
    updateArtworkStatus,
    deleteArtwork
} = require('../controllers/artworkController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');
const { uploadArtworkImage } = require('../config/upload');

router.get('/', getArtworks);
router.get('/mine', authenticateApi, authorizeApi('seller'), getMyArtworks);
router.get('/:id', getArtworkById);
router.post('/', authenticateApi, authorizeApi('seller', 'admin'), uploadArtworkImage.single('image'), createArtwork);
router.put('/:id', authenticateApi, authorizeApi('seller', 'admin'), uploadArtworkImage.single('image'), updateArtwork);
router.patch('/:id/status', authenticateApi, authorizeApi('seller', 'admin'), updateArtworkStatus);
router.delete('/:id', authenticateApi, authorizeApi('seller', 'admin'), deleteArtwork);

module.exports = router;
