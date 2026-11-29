const jwt = require('jsonwebtoken');
const User = require('../models/User');

function extractToken(req) {
    if (req.cookies && req.cookies.token) {
        return req.cookies.token;
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }

    return null;
}

async function resolveUserFromRequest(req) {
    const token = extractToken(req);
    if (!token) return null;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        if (!user || user.isActive === false) return null;
        return user;
    } catch {
        return null;
    }
}

async function authenticateApi(req, res, next) {
    const user = await resolveUserFromRequest(req);
    if (!user) {
        return res.status(401).json({ error: 'Não autenticado. Faça login para continuar.' });
    }
    req.user = user;
    next();
}

async function authenticatePage(req, res, next) {
    const user = await resolveUserFromRequest(req);
    if (!user) {
        res.clearCookie('token');
        return res.redirect('/login');
    }
    req.user = user;
    next();
}

async function redirectIfAuthenticated(req, res, next) {
    const user = await resolveUserFromRequest(req);
    if (user) {
        return res.redirect(user.roles.includes('admin') ? '/admin' : '/home');
    }
    next();
}

function authorizeApi(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Não autenticado.' });
        }

        const hasPermission = req.user.roles.some((role) => allowedRoles.includes(role));
        if (!hasPermission) {
            return res.status(403).json({ error: 'Acesso negado. Permissão insuficiente.' });
        }

        next();
    };
}

function authorizePage(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.redirect('/login');
        }

        const hasPermission = req.user.roles.some((role) => allowedRoles.includes(role));
        if (!hasPermission) {
            return res.redirect(req.user.roles.includes('admin') ? '/admin' : '/home');
        }

        next();
    };
}

module.exports = {
    authenticateApi,
    authenticatePage,
    redirectIfAuthenticated,
    authorizeApi,
    authorizePage
};
