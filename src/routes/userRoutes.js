const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    getUsers,
    getUserById,
    deleteUser,
    deleteAllUsers
} = require('../controllers/userController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);

router.get('/me', authenticateApi, getMe);
router.get('/', authenticateApi, authorizeApi('admin'), getUsers);
router.get('/:id', authenticateApi, getUserById);
router.delete('/', authenticateApi, authorizeApi('admin'), deleteAllUsers);
router.delete('/:id', authenticateApi, authorizeApi('admin'), deleteUser);

module.exports = router;
