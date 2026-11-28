const Artwork = require('../models/Artwork');

exports.getArtworks = async (req, res) => {
    try {
        const artworks = await Artwork.find().populate('seller', 'name district avatarUrl');
        res.json(artworks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createArtwork = async (req, res) => {
    try {
        const { title, description, price, category, imageUrl } = req.body;
        const isAdmin = req.user.roles.includes('admin');
        const sellerId = isAdmin && req.body.seller ? req.body.seller : req.user._id;

        const newArtwork = new Artwork({
            title,
            description,
            price,
            category,
            imageUrl,
            seller: sellerId
        });

        const savedArtwork = await newArtwork.save();
        res.status(201).json(savedArtwork);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};
