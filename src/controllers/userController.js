const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { removeLocalUpload } = require('../config/upload');

const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
};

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

exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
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

        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        res.json(user);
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

        const deletedUser = await User.findByIdAndDelete(req.params.id);
        if (!deletedUser) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        res.json({ message: 'Usuário deletado com sucesso.' });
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
