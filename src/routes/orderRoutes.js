const express = require('express');
const router = express.Router();
const {
    createOrder,
    getMyPurchases,
    getMySales,
    getAllOrders
} = require('../controllers/orderController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');

router.post('/', authenticateApi, authorizeApi('buyer', 'seller'), createOrder);
router.get('/purchases', authenticateApi, authorizeApi('buyer', 'seller'), getMyPurchases);
router.get('/sales', authenticateApi, authorizeApi('seller'), getMySales);
router.get('/', authenticateApi, authorizeApi('admin'), getAllOrders);

module.exports = router;
