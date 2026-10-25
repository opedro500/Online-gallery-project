const User = require('../models/User');
const bcrypt = require('bcrypt');

exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, roles } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ error: 'E-mail já cadastrado.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            name,
            email,
            password: hashedPassword,
            roles
        });

        const savedUser = await user.save();
        res.status(201).json({ 
            message: 'Usuário criado com sucesso!', 
            userId: savedUser._id 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};