const express = require('express');
const router = express.Router();
const {
    createOrder,
    getMyPurchases,
    getMySales,
    updateOrderStatus,
    getAllOrders,
    deleteOrder,
    deleteAllOrders
} = require('../controllers/orderController');
const { authenticateApi, authorizeApi } = require('../middlewares/authMiddleware');

router.post('/', authenticateApi, authorizeApi('buyer', 'seller'), createOrder);
router.get('/purchases', authenticateApi, authorizeApi('buyer', 'seller'), getMyPurchases);
router.get('/sales', authenticateApi, authorizeApi('seller'), getMySales);
router.patch('/:id/status', authenticateApi, authorizeApi('buyer', 'seller', 'admin'), updateOrderStatus);
router.get('/', authenticateApi, authorizeApi('admin'), getAllOrders);
router.delete('/', authenticateApi, authorizeApi('admin'), deleteAllOrders);
router.delete('/:id', authenticateApi, authorizeApi('admin'), deleteOrder);

module.exports = router;
