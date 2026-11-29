const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    artwork: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, default: 1, min: 1 },
    imageUrl: { type: String, required: true }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: {
        type: [orderItemSchema],
        validate: {
            validator: (v) => Array.isArray(v) && v.length > 0,
            message: 'O pedido deve conter pelo menos uma obra.'
        }
    },
    totalPrice: { type: Number, required: true, min: 0 },
    shippingAddress: {
        street: { type: String, required: true, trim: true },
        neighborhood: { type: String, required: true, trim: true },
        city: { type: String, default: 'Natal - RN', trim: true },
        notes: { type: String, default: '', trim: true }
    },
    status: {
        type: String,
        enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'],
        default: 'paid'
    }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
