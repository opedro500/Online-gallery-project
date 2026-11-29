const Order = require('../models/Order');
const Artwork = require('../models/Artwork');

function normalizeOrderItems(body) {
    if (Array.isArray(body.items) && body.items.length > 0) {
        const grouped = new Map();
        for (const entry of body.items) {
            const id = String(entry.artworkId || entry.id || '').trim();
            const qty = parseInt(entry.quantity, 10) || 1;
            if (!id || qty < 1) return null;
            grouped.set(id, (grouped.get(id) || 0) + qty);
        }
        return [...grouped.entries()].map(([artworkId, quantity]) => ({ artworkId, quantity }));
    }

    if (Array.isArray(body.artworkIds) && body.artworkIds.length > 0) {
        const grouped = new Map();
        for (const rawId of body.artworkIds) {
            const id = String(rawId).trim();
            if (!id) return null;
            grouped.set(id, (grouped.get(id) || 0) + 1);
        }
        return [...grouped.entries()].map(([artworkId, quantity]) => ({ artworkId, quantity }));
    }

    return [];
}

exports.createOrder = async (req, res) => {
    const decremented = [];

    try {
        const { shippingAddress } = req.body;
        const requestedItems = normalizeOrderItems(req.body);

        if (!requestedItems || requestedItems.length === 0) {
            return res.status(400).json({ error: 'O carrinho está vazio ou contém quantidades inválidas.' });
        }

        if (!shippingAddress || !shippingAddress.street?.trim() || !shippingAddress.neighborhood?.trim()) {
            return res.status(400).json({ error: 'Informe o endereço e o bairro para entrega.' });
        }

        const uniqueIds = requestedItems.map((i) => i.artworkId);
        const artworks = await Artwork.find({ _id: { $in: uniqueIds } });

        if (artworks.length !== uniqueIds.length) {
            return res.status(404).json({ error: 'Uma ou mais obras do carrinho não foram encontradas.' });
        }

        const artworkMap = new Map(artworks.map((a) => [String(a._id), a]));

        for (const reqItem of requestedItems) {
            const art = artworkMap.get(reqItem.artworkId);
            const currentQty = art.quantity ?? 1;

            if (art.seller.equals(req.user._id)) {
                return res.status(400).json({ error: `Você não pode comprar sua própria obra: ${art.title}.` });
            }

            if (art.status !== 'available' || currentQty < 1) {
                return res.status(409).json({ error: `Obra esgotada ou indisponível: ${art.title}.` });
            }

            if (reqItem.quantity > currentQty) {
                return res.status(409).json({
                    error: `Estoque insuficiente para "${art.title}" (disponível: ${currentQty}).`
                });
            }
        }

        // Baixa atômica de estoque por obra
        for (const reqItem of requestedItems) {
            const art = artworkMap.get(reqItem.artworkId);
            if (art.quantity === undefined) {
                await Artwork.updateOne({ _id: art._id, quantity: { $exists: false } }, { $set: { quantity: 1 } });
            }

            const updated = await Artwork.findOneAndUpdate(
                { _id: reqItem.artworkId, status: 'available', quantity: { $gte: reqItem.quantity } },
                { $inc: { quantity: -reqItem.quantity } },
                { new: true }
            );

            if (!updated) {
                // Reverte baixas anteriores em caso de concorrência
                for (const prev of decremented) {
                    await Artwork.updateOne(
                        { _id: prev.artworkId },
                        { $inc: { quantity: prev.quantity }, $set: { status: 'available' } }
                    );
                }
                return res.status(409).json({
                    error: `Estoque insuficiente para "${art.title}". Atualize seu carrinho e tente novamente.`
                });
            }

            decremented.push(reqItem);

            if (updated.quantity <= 0) {
                await Artwork.updateOne({ _id: updated._id }, { $set: { quantity: 0, status: 'sold' } });
            }
        }

        const items = requestedItems.map((reqItem) => {
            const art = artworkMap.get(reqItem.artworkId);
            return {
                artwork: art._id,
                seller: art.seller,
                title: art.title,
                price: art.price,
                quantity: reqItem.quantity,
                imageUrl: art.imageUrl
            };
        });

        const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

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
        for (const prev of decremented) {
            await Artwork.updateOne(
                { _id: prev.artworkId },
                { $inc: { quantity: prev.quantity }, $set: { status: 'available' } }
            ).catch(() => {});
        }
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
            const sellerTotal = myItems.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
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
