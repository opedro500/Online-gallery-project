const Artwork = require('../models/Artwork');
const { removeLocalUpload } = require('../config/upload');

exports.getArtworks = async (req, res) => {
    try {
        const { category, seller, status, q } = req.query;
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);

        const filter = {};
        if (category) filter.category = category;
        if (seller) filter.seller = seller;
        if (status) filter.status = status;
        if (q && String(q).trim()) {
            const regex = new RegExp(String(q).trim(), 'i');
            filter.$or = [{ title: regex }, { description: regex }];
        }

        const [artworks, total] = await Promise.all([
            Artwork.find(filter)
                .populate('seller', 'name district avatarUrl')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Artwork.countDocuments(filter)
        ]);

        res.json({
            artworks,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1
            }
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'Filtro inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.getMyArtworks = async (req, res) => {
    try {
        const artworks = await Artwork.find({ seller: req.user._id })
            .populate('seller', 'name district avatarUrl')
            .sort({ createdAt: -1 });
        res.json(artworks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getArtworkById = async (req, res) => {
    try {
        const artwork = await Artwork.findById(req.params.id)
            .populate('seller', 'name email district bio avatarUrl');
        if (!artwork) {
            return res.status(404).json({ error: 'Obra não encontrada.' });
        }
        res.json(artwork);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID da obra inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.createArtwork = async (req, res) => {
    try {
        const { title, description, price, category, status, dimensions, year, quantity } = req.body;
        const imageUrl = req.file ? `/uploads/artworks/${req.file.filename}` : req.body.imageUrl;

        if (!imageUrl) {
            return res.status(400).json({ error: 'Envie uma imagem para a obra.' });
        }

        const parsedPrice = Number(price);
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
            if (req.file) removeLocalUpload(imageUrl);
            return res.status(400).json({ error: 'Preço inválido.' });
        }

        const parsedQuantity = quantity !== undefined && quantity !== '' ? parseInt(quantity, 10) : 1;
        if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
            if (req.file) removeLocalUpload(imageUrl);
            return res.status(400).json({ error: 'Quantidade inválida.' });
        }

        const isAdmin = req.user.roles.includes('admin');
        if (isAdmin && !req.body.seller) {
            if (req.file) removeLocalUpload(imageUrl);
            return res.status(400).json({ error: 'Selecione o artista responsável pela obra.' });
        }

        const sellerId = isAdmin ? req.body.seller : req.user._id;
        let finalStatus = status || 'available';
        if (parsedQuantity === 0 && finalStatus !== 'inactive') {
            finalStatus = 'sold';
        }

        const newArtwork = new Artwork({
            title,
            description,
            price: parsedPrice,
            category,
            imageUrl,
            quantity: parsedQuantity,
            status: finalStatus,
            dimensions: dimensions || '',
            year: year ? Number(year) : undefined,
            seller: sellerId
        });

        const savedArtwork = await newArtwork.save();
        await savedArtwork.populate('seller', 'name district avatarUrl');

        res.status(201).json(savedArtwork);
    } catch (error) {
        if (req.file) {
            removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
        }
        res.status(400).json({ error: error.message });
    }
};

exports.updateArtwork = async (req, res) => {
    try {
        const artwork = await Artwork.findById(req.params.id);
        if (!artwork) {
            if (req.file) removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
            return res.status(404).json({ error: 'Obra não encontrada.' });
        }

        const isAdmin = req.user.roles.includes('admin');
        const isOwner = artwork.seller.equals(req.user._id);
        if (!isAdmin && !isOwner) {
            if (req.file) removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
            return res.status(403).json({ error: 'Você só pode editar suas próprias obras.' });
        }

        const updatableFields = ['title', 'description', 'category', 'status', 'dimensions'];
        for (const field of updatableFields) {
            if (req.body[field] !== undefined) {
                artwork[field] = req.body[field];
            }
        }

        if (req.body.price !== undefined) {
            const parsedPrice = Number(req.body.price);
            if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
                if (req.file) removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
                return res.status(400).json({ error: 'Preço inválido.' });
            }
            artwork.price = parsedPrice;
        }

        if (req.body.quantity !== undefined && req.body.quantity !== '') {
            const parsedQuantity = parseInt(req.body.quantity, 10);
            if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
                if (req.file) removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
                return res.status(400).json({ error: 'Quantidade inválida.' });
            }
            artwork.quantity = parsedQuantity;
        }

        if (artwork.quantity === 0 && artwork.status !== 'inactive') {
            artwork.status = 'sold';
        } else if (artwork.quantity > 0 && artwork.status === 'sold' && req.body.status !== 'sold') {
            artwork.status = 'available';
        }

        if (req.body.year !== undefined) {
            artwork.year = req.body.year ? Number(req.body.year) : undefined;
        }

        if (isAdmin && req.body.seller) {
            artwork.seller = req.body.seller;
        }

        if (req.file) {
            const oldImage = artwork.imageUrl;
            artwork.imageUrl = `/uploads/artworks/${req.file.filename}`;
            removeLocalUpload(oldImage);
        } else if (req.body.imageUrl) {
            artwork.imageUrl = req.body.imageUrl;
        }

        const updatedArtwork = await artwork.save();
        await updatedArtwork.populate('seller', 'name district avatarUrl');

        res.json(updatedArtwork);
    } catch (error) {
        if (req.file) removeLocalUpload(`/uploads/artworks/${req.file.filename}`);
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID da obra inválido.' });
        }
        res.status(400).json({ error: error.message });
    }
};

exports.updateArtworkStatus = async (req, res) => {
    try {
        const artwork = await Artwork.findById(req.params.id);
        if (!artwork) {
            return res.status(404).json({ error: 'Obra não encontrada.' });
        }

        const isAdmin = req.user.roles.includes('admin');
        const isOwner = artwork.seller.equals(req.user._id);
        if (!isAdmin && !isOwner) {
            return res.status(403).json({ error: 'Permissão insuficiente para alterar o status desta obra.' });
        }

        const requested = req.body.status;
        if (!['available', 'inactive', 'sold'].includes(requested)) {
            return res.status(400).json({ error: 'Status inválido. Use available, inactive ou sold.' });
        }

        if (requested === 'available' && (artwork.quantity ?? 1) <= 0) {
            artwork.status = 'sold';
        } else {
            artwork.status = requested;
        }

        await artwork.save();
        res.json({
            message: artwork.status === 'inactive' ? 'Obra desativada com sucesso.' : 'Status da obra atualizado.',
            artwork
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID da obra inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.deleteArtwork = async (req, res) => {
    try {
        const artwork = await Artwork.findById(req.params.id);
        if (!artwork) {
            return res.status(404).json({ error: 'Obra não encontrada.' });
        }

        const isAdmin = req.user.roles.includes('admin');
        const isOwner = artwork.seller.equals(req.user._id);
        if (!isAdmin && !isOwner) {
            return res.status(403).json({ error: 'Você só pode deletar suas próprias obras.' });
        }

        const oldImage = artwork.imageUrl;
        await artwork.deleteOne();
        removeLocalUpload(oldImage);

        res.json({ message: 'Obra deletada com sucesso.' });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID da obra inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};
