const mongoose = require('mongoose');

const artworkSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: [0, 'O preço não pode ser negativo.'] },
    category: {
        type: String,
        required: true,
        enum: ['Paintings', 'Photography', 'Illustrations', 'Architecture', 'Sculptures', 'Drawings']
    },
    imageUrl: { type: String, required: true },
    status: {
        type: String,
        enum: ['available', 'sold', 'inactive'],
        default: 'available'
    },
    dimensions: { type: String, default: '', trim: true },
    year: { type: Number },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Artwork', artworkSchema);
