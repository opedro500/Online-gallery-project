const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateMe,
    becomeArtist,
    getAdminStats,
    getUsers,
    getUserById,
    updateUser,
    toggleUserActiveStatus,
    deleteUser,
    deleteAllUsers
} = require('../controllers/userController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');
const { uploadAvatarImage } = require('../config/upload');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);

router.get('/me', authenticateApi, getMe);
router.patch('/me', authenticateApi, uploadAvatarImage.single('avatar'), updateMe);
router.patch('/me/become-artist', authenticateApi, becomeArtist);

router.get('/admin/stats', authenticateApi, authorizeApi('admin'), getAdminStats);

router.get('/', authenticateApi, authorizeApi('admin'), getUsers);
router.get('/:id', authenticateApi, getUserById);
router.put('/:id', authenticateApi, authorizeApi('admin'), updateUser);
router.patch('/:id/status', authenticateApi, authorizeApi('admin'), toggleUserActiveStatus);
router.delete('/', authenticateApi, authorizeApi('admin'), deleteAllUsers);
router.delete('/:id', authenticateApi, authorizeApi('admin'), deleteUser);

module.exports = router;
