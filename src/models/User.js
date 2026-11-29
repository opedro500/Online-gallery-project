const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    roles: {
        type: [String],
        enum: ['buyer', 'seller', 'admin'],
        default: ['buyer']
    },
    avatarUrl: { type: String, default: '/assets/images/default-avatar.svg' },
    bio: { type: String, default: '', trim: true },
    district: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);