require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const connectDB = require('./config/db');

const artworkRoutes = require('./routes/artworkRoutes');
const userRoutes = require('./routes/userRoutes');
const { authenticatePage, redirectIfAuthenticated } = require('./middlewares/authMiddleware');

const app = express();
const viewsDir = path.join(__dirname, 'resources', 'views');

connectDB();

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Apenas assets estáticos e componentes compartilhados ficam públicos
app.use('/assets', express.static(path.join(__dirname, 'resources', 'assets')));
app.use('/components', express.static(path.join(viewsDir, 'components')));

// Rotas da API
app.use('/api/artworks', artworkRoutes);
app.use('/api/users', userRoutes);

// Rotas de páginas (com proteção real no servidor via cookie JWT httpOnly)
app.get('/', (req, res) => {
    res.redirect('/home');
});

app.get(['/login', '/login.html'], redirectIfAuthenticated, (req, res) => {
    res.sendFile(path.join(viewsDir, 'login.html'));
});

app.get(['/register', '/register.html'], redirectIfAuthenticated, (req, res) => {
    res.sendFile(path.join(viewsDir, 'register.html'));
});

app.get(['/home', '/home.html'], authenticatePage, (req, res) => {
    res.sendFile(path.join(viewsDir, 'home.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
