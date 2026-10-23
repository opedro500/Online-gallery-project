const Artwork = require('../models/Artwork');
const User = require('../models/User');

exports.getArtworks = async (req, res) => {
    try {
        const artworks = await Artwork.find().populate('seller', 'name');
        res.json(artworks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createArtwork = async (req, res) => {
    try {
        const newArtwork = new Artwork(req.body);
        const savedArtwork = await newArtwork.save();
        res.status(201).json(savedArtwork);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};