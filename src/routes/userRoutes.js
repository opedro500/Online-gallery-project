const express = require('express');
const router = express.Router();
const { registerUser, loginUser, logoutUser, getUsers, getUserById, deleteUser, deleteAllUsers } = require('../controllers/userController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/', getUsers);
router.get('/:id', getUserById);
router.delete('/', deleteAllUsers);
router.delete('/:id', deleteUser);

module.exports = router;