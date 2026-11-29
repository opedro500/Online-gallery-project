const Order = require('../models/Order');
const Artwork = require('../models/Artwork');

exports.createOrder = async (req, res) => {
    try {
        const { artworkIds, shippingAddress } = req.body;

        if (!Array.isArray(artworkIds) || artworkIds.length === 0) {
            return res.status(400).json({ error: 'O carrinho está vazio.' });
        }

        if (!shippingAddress || !shippingAddress.street?.trim() || !shippingAddress.neighborhood?.trim()) {
            return res.status(400).json({ error: 'Informe o endereço e o bairro para entrega.' });
        }

        const uniqueIds = [...new Set(artworkIds.map(String))];
        const artworks = await Artwork.find({ _id: { $in: uniqueIds } });

        if (artworks.length !== uniqueIds.length) {
            return res.status(404).json({ error: 'Uma ou mais obras do carrinho não foram encontradas.' });
        }

        const unavailable = artworks.filter((a) => a.status !== 'available');
        if (unavailable.length > 0) {
            const titles = unavailable.map((a) => a.title).join(', ');
            return res.status(409).json({ error: `Obra(s) indisponível(is): ${titles}.` });
        }

        const ownArtworks = artworks.filter((a) => a.seller.equals(req.user._id));
        if (ownArtworks.length > 0) {
            const titles = ownArtworks.map((a) => a.title).join(', ');
            return res.status(400).json({ error: `Você não pode comprar sua própria obra: ${titles}.` });
        }

        const updateResult = await Artwork.updateMany(
            { _id: { $in: uniqueIds }, status: 'available' },
            { $set: { status: 'sold' } }
        );

        if (updateResult.modifiedCount !== uniqueIds.length) {
            return res.status(409).json({
                error: 'Uma ou mais obras acabaram de ser vendidas. Atualize seu carrinho e tente novamente.'
            });
        }

        const items = artworks.map((art) => ({
            artwork: art._id,
            seller: art.seller,
            title: art.title,
            price: art.price,
            imageUrl: art.imageUrl
        }));

        const totalPrice = items.reduce((sum, item) => sum + item.price, 0);

        const order = await Order.create({
            buyer: req.user._id,
            items,
            totalPrice,
            shippingAddress: {
                street: shippingAddress.street.trim(),
                neighborhood: shippingAddress.neighborhood.trim(),
                city: (shippingAddress.city || 'Natal - RN').trim(),
                notes: (shippingAddress.notes || '').trim()
            },
            status: 'paid'
        });

        await order.populate('items.seller', 'name district');

        res.status(201).json({
            message: 'Compra realizada com sucesso!',
            order
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID de obra inválido no carrinho.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.getMyPurchases = async (req, res) => {
    try {
        const orders = await Order.find({ buyer: req.user._id })
            .populate('items.seller', 'name district')
            .sort({ createdAt: -1 })
            .lean();
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getMySales = async (req, res) => {
    try {
        const sellerId = req.user._id;
        const orders = await Order.find({ 'items.seller': sellerId })
            .populate('buyer', 'name email district')
            .sort({ createdAt: -1 })
            .lean();

        const sales = orders.map((order) => {
            const myItems = order.items.filter((item) => String(item.seller) === String(sellerId));
            const sellerTotal = myItems.reduce((sum, item) => sum + item.price, 0);
            return {
                _id: order._id,
                createdAt: order.createdAt,
                status: order.status,
                buyer: order.buyer,
                shippingAddress: order.shippingAddress,
                items: myItems,
                sellerTotal
            };
        });

        res.json(sales);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('buyer', 'name email')
            .populate('items.seller', 'name email')
            .sort({ createdAt: -1 })
            .lean();
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
