require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

async function seedAdmin() {
    const adminName = process.env.ADMIN_NAME || 'Administrador';
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || '';

    if (!process.env.MONGO_URI) {
        console.error('Erro: MONGO_URI não definida no .env.');
        process.exit(1);
    }

    if (!adminEmail || !adminPassword) {
        console.error('Erro: defina ADMIN_EMAIL e ADMIN_PASSWORD no arquivo .env antes de rodar o seed.');
        process.exit(1);
    }

    if (adminPassword.length < 6) {
        console.error('Erro: ADMIN_PASSWORD deve ter pelo menos 6 caracteres.');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);

        const existingUser = await User.findOne({ email: adminEmail });
        if (existingUser) {
            const isExclusiveAdmin =
                existingUser.roles.length === 1 && existingUser.roles[0] === 'admin';
            if (!isExclusiveAdmin) {
                existingUser.roles = ['admin'];
                await existingUser.save();
                console.log(`Usuário existente (${adminEmail}) atualizado para role exclusiva admin.`);
            } else {
                console.log(`Admin (${adminEmail}) já existe no banco.`);
            }
            return;
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword, salt);

        await User.create({
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            roles: ['admin']
        });

        console.log(`Admin criado com sucesso: ${adminEmail}`);
    } catch (error) {
        console.error('Erro ao criar admin:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin();
