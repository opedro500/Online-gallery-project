require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const connectDB = require('./config/db');

const artworkRoutes = require('./routes/artworkRoutes');
const userRoutes = require('./routes/userRoutes');
const orderRoutes = require('./routes/orderRoutes');
const {
    authenticatePage,
    authorizePage,
    redirectIfAuthenticated
} = require('./middlewares/authMiddleware');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();
const viewsDir = path.join(__dirname, 'resources', 'views');

connectDB();

// Cabeçalhos de segurança HTTP (CSP desabilitada para permitir CDNs/preview inline atuais)
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Limitação de tentativas para rotas de autenticação
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.' }
});

app.use('/api/users/login', authLimiter);
app.use('/api/users/register', authLimiter);

// Assets estáticos, componentes e uploads públicos
app.use('/assets', express.static(path.join(__dirname, 'resources', 'assets')));
app.use('/components', express.static(path.join(viewsDir, 'components')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rotas da API
app.use('/api/artworks', artworkRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);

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

app.get(['/home', '/home.html'], authenticatePage, authorizePage('buyer', 'seller'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'home.html'));
});

app.get(['/artwork', '/artwork.html'], authenticatePage, authorizePage('buyer', 'seller'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'artwork.html'));
});

app.get(['/cart', '/cart.html'], authenticatePage, authorizePage('buyer', 'seller'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'cart.html'));
});

app.get(['/profile', '/profile.html'], authenticatePage, authorizePage('buyer', 'seller'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'profile.html'));
});

app.get(['/seller', '/seller.html'], authenticatePage, authorizePage('seller'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'seller.html'));
});

app.get(['/admin', '/admin.html'], authenticatePage, authorizePage('admin'), (req, res) => {
    res.sendFile(path.join(viewsDir, 'admin.html'));
});

// 404 e tratamento centralizado de erros
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
