const User = require('../models/User');
const Artwork = require('../models/Artwork');
const Order = require('../models/Order');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { removeLocalUpload } = require('../config/upload');

const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
};

function normalizeRoles(inputRoles) {
    if (!Array.isArray(inputRoles) || inputRoles.length === 0) {
        return null;
    }

    const validRoles = ['buyer', 'seller', 'admin'];
    const filtered = [...new Set(inputRoles.filter((r) => validRoles.includes(r)))];
    if (filtered.length === 0) return null;

    // Admin é uma role exclusiva (não acumula buyer/seller)
    if (filtered.includes('admin')) {
        return ['admin'];
    }

    // Usuários comuns sempre possuem 'buyer' (e opcionalmente 'seller')
    if (!filtered.includes('buyer')) {
        filtered.unshift('buyer');
    }
    return filtered;
}

exports.registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !name.trim() || !email || !password) {
            return res.status(400).json({ error: 'Nome, e-mail e senha são obrigatórios.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({ error: 'E-mail inválido.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
        }

        const userExists = await User.findOne({ email: normalizedEmail });
        if (userExists) {
            return res.status(400).json({ error: 'E-mail já cadastrado.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            roles: ['buyer']
        });

        const savedUser = await user.save();
        res.status(201).json({
            message: 'Usuário criado com sucesso!',
            userId: savedUser._id,
            user: {
                id: savedUser._id,
                name: savedUser.name,
                email: savedUser.email,
                roles: savedUser.roles
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas.' });
        }

        if (user.isActive === false) {
            return res.status(403).json({ error: 'Esta conta está desativada. Entre em contato com o suporte.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Credenciais inválidas.' });
        }

        const token = jwt.sign(
            { userId: user._id, roles: user.roles },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.cookie('token', token, COOKIE_OPTIONS);

        res.json({
            message: 'Login bem-sucedido',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                roles: user.roles
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.logoutUser = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    });
    res.status(200).json({ message: 'Logout realizado com sucesso.' });
};

exports.getMe = (req, res) => {
    res.json({
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            roles: req.user.roles,
            avatarUrl: req.user.avatarUrl,
            bio: req.user.bio,
            district: req.user.district
        }
    });
};

exports.updateMe = async (req, res) => {
    try {
        if (req.user.roles.includes('admin')) {
            if (req.file) removeLocalUpload(`/uploads/avatars/${req.file.filename}`);
            return res.status(403).json({ error: 'Contas admin devem ser gerenciadas pelo painel administrativo.' });
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        if (req.body.name !== undefined) {
            const trimmedName = String(req.body.name).trim();
            if (!trimmedName) {
                return res.status(400).json({ error: 'O nome não pode ficar vazio.' });
            }
            user.name = trimmedName;
        }

        if (req.body.bio !== undefined) {
            user.bio = String(req.body.bio).trim();
        }

        if (req.body.district !== undefined) {
            user.district = String(req.body.district).trim();
        }

        if (req.file) {
            const oldAvatar = user.avatarUrl;
            user.avatarUrl = `/uploads/avatars/${req.file.filename}`;
            removeLocalUpload(oldAvatar);
        }

        if (user.roles.includes('seller') && !String(user.district || '').trim()) {
            return res.status(400).json({ error: 'O bairro é obrigatório para usuários com papel de Artista.' });
        }

        await user.save();

        res.json({
            message: 'Perfil atualizado com sucesso.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                roles: user.roles,
                avatarUrl: user.avatarUrl,
                bio: user.bio,
                district: user.district
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.becomeArtist = async (req, res) => {
    try {
        if (req.user.roles.includes('admin')) {
            return res.status(403).json({ error: 'Contas admin não podem se tornar artistas.' });
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        const district = req.body.district !== undefined ? String(req.body.district).trim() : user.district;
        const bio = req.body.bio !== undefined ? String(req.body.bio).trim() : user.bio;

        if (!district) {
            return res.status(400).json({ error: 'Informe seu bairro para ativar o perfil de artista.' });
        }

        user.district = district;
        user.bio = bio;

        if (!user.roles.includes('seller')) {
            user.roles.push('seller');
        }

        await user.save();

        const token = jwt.sign(
            { userId: user._id, roles: user.roles },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.cookie('token', token, COOKIE_OPTIONS);

        res.json({
            message: 'Parabéns! Seu perfil de artista foi ativado.',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                roles: user.roles,
                avatarUrl: user.avatarUrl,
                bio: user.bio,
                district: user.district
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAdminStats = async (req, res) => {
    try {
        const [
            totalUsers,
            totalBuyers,
            totalSellers,
            totalAdmins,
            totalArtworks,
            availableArtworks,
            soldArtworks,
            totalOrders
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ roles: 'buyer' }),
            User.countDocuments({ roles: 'seller' }),
            User.countDocuments({ roles: 'admin' }),
            Artwork.countDocuments(),
            Artwork.countDocuments({ status: 'available' }),
            Artwork.countDocuments({ status: 'sold' }),
            Order.countDocuments()
        ]);

        res.json({
            totalUsers,
            totalBuyers,
            totalSellers,
            totalAdmins,
            totalArtworks,
            availableArtworks,
            soldArtworks,
            totalOrders
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getUsers = async (req, res) => {
    try {
        const { role, q } = req.query;
        const filter = {};
        if (role && ['buyer', 'seller', 'admin'].includes(role)) {
            filter.roles = role;
        }
        if (q && String(q).trim()) {
            const regex = new RegExp(String(q).trim(), 'i');
            filter.$or = [{ name: regex }, { email: regex }, { district: regex }];
        }

        const [users, counts] = await Promise.all([
            User.find(filter).select('-password').sort({ createdAt: -1 }).lean(),
            Artwork.aggregate([{ $group: { _id: '$seller', count: { $sum: 1 } } }])
        ]);

        const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
        const enriched = users.map((u) => ({
            ...u,
            artworksCount: countMap.get(String(u._id)) || 0
        }));

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const isAdmin = req.user.roles.includes('admin');
        const isSelf = req.user._id.toString() === req.params.id;
        if (!isAdmin && !isSelf) {
            return res.status(403).json({ error: 'Acesso negado.' });
        }

        const user = await User.findById(req.params.id).select('-password').lean();
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        const artworks = await Artwork.find({ seller: user._id }).sort({ createdAt: -1 }).lean();
        res.json({ ...user, artworks });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID de usuário inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        if (req.body.name !== undefined) {
            const trimmedName = String(req.body.name).trim();
            if (!trimmedName) {
                return res.status(400).json({ error: 'O nome não pode ficar vazio.' });
            }
            user.name = trimmedName;
        }

        if (req.body.email !== undefined) {
            const normalizedEmail = String(req.body.email).trim().toLowerCase();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({ error: 'E-mail inválido.' });
            }
            const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
            if (conflict) {
                return res.status(400).json({ error: 'Já existe outro usuário com este e-mail.' });
            }
            user.email = normalizedEmail;
        }

        if (req.body.district !== undefined) {
            user.district = String(req.body.district).trim();
        }

        if (req.body.bio !== undefined) {
            user.bio = String(req.body.bio).trim();
        }

        if (req.body.roles !== undefined) {
            const normalized = normalizeRoles(req.body.roles);
            if (!normalized) {
                return res.status(400).json({ error: 'Roles inválidas.' });
            }
            const isSelf = req.user._id.toString() === user._id.toString();
            if (isSelf && !normalized.includes('admin')) {
                return res.status(400).json({ error: 'Você não pode remover sua própria permissão de admin.' });
            }
            user.roles = normalized;
        }

        if (user.roles.includes('seller') && !String(user.district || '').trim()) {
            return res.status(400).json({ error: 'O bairro é obrigatório para usuários com papel de Artista.' });
        }

        await user.save();

        const sanitized = user.toObject();
        delete sanitized.password;

        res.json({
            message: 'Usuário atualizado com sucesso.',
            user: sanitized
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID de usuário inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

async function cancelOpenOrdersForUser(userId) {
    const openOrders = await Order.find({
        $or: [{ buyer: userId }, { 'items.seller': userId }],
        status: { $in: ['paid', 'shipped'] }
    });

    for (const order of openOrders) {
        for (const item of order.items) {
            // Devolve estoque para obras de outros artistas que continuam ativos
            if (String(item.seller) !== String(userId)) {
                const art = await Artwork.findById(item.artwork);
                if (art && art.status !== 'inactive') {
                    art.quantity = (art.quantity || 0) + (item.quantity || 1);
                    if (art.status === 'sold' && art.quantity > 0) {
                        art.status = 'available';
                    }
                    await art.save();
                }
            }
        }
        order.status = 'cancelled';
        await order.save();
    }

    return openOrders.length;
}

exports.toggleUserActiveStatus = async (req, res) => {
    try {
        if (req.user._id.toString() === req.params.id) {
            return res.status(400).json({ error: 'Você não pode desativar sua própria conta.' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        const nextState =
            typeof req.body.isActive === 'boolean' ? req.body.isActive : user.isActive === false;

        user.isActive = nextState;
        await user.save();

        let affectedArtworks = 0;
        let cancelledOrdersCount = 0;
        if (!nextState) {
            const result = await Artwork.updateMany(
                { seller: user._id, status: 'available' },
                { $set: { status: 'inactive' } }
            );
            affectedArtworks = result.modifiedCount;
            cancelledOrdersCount = await cancelOpenOrdersForUser(user._id);
        }

        res.json({
            message: nextState
                ? 'Usuário reativado com sucesso.'
                : 'Usuário desativado com sucesso.',
            isActive: user.isActive,
            deactivatedArtworksCount: affectedArtworks,
            cancelledOrdersCount
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID de usuário inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        if (req.user._id.toString() === req.params.id) {
            return res.status(400).json({ error: 'Você não pode deletar a própria conta por esta rota.' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        const cancelledOrdersCount = await cancelOpenOrdersForUser(user._id);

        const userArtworks = await Artwork.find({ seller: user._id });
        userArtworks.forEach((art) => removeLocalUpload(art.imageUrl));
        const deletedArtworks = await Artwork.deleteMany({ seller: user._id });

        removeLocalUpload(user.avatarUrl);
        await user.deleteOne();

        res.json({
            message: 'Usuário deletado com sucesso.',
            deletedArtworksCount: deletedArtworks.deletedCount,
            cancelledOrdersCount
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ error: 'ID de usuário inválido.' });
        }
        res.status(500).json({ error: error.message });
    }
};

exports.deleteAllUsers = async (req, res) => {
    try {
        const result = await User.deleteMany({ _id: { $ne: req.user._id } });
        res.json({
            message: 'Usuários deletados com sucesso (conta admin atual preservada).',
            deletedCount: result.deletedCount
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
