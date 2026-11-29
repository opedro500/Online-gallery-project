const multer = require('multer');

function notFoundHandler(req, res, next) {
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(404).json({ error: 'Rota da API não encontrada.' });
    }
    return res.redirect('/home');
}

function errorHandler(err, req, res, next) {
    if (!err) return next();

    // Erros de upload (Multer)
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'Arquivo muito grande. Verifique o limite permitido.' });
        }
        return res.status(400).json({ error: err.message });
    }

    if (err.message && err.message.includes('Formato de imagem inválido')) {
        return res.status(400).json({ error: err.message });
    }

    // Mongoose: ObjectId inválido
    if (err.name === 'CastError') {
        return res.status(400).json({ error: 'Identificador inválido.' });
    }

    // Mongoose: erro de validação
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors || {}).map((e) => e.message);
        return res.status(400).json({ error: messages.join(' ') || 'Dados inválidos.' });
    }

    // MongoDB: chave duplicada (ex.: e-mail já cadastrado)
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern || {})[0] || 'campo';
        return res.status(409).json({ error: `Já existe um registro com este ${field}.` });
    }

    // JWT inválido ou expirado
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
    }

    const status = err.statusCode || err.status || 500;
    const message =
        status >= 500 && process.env.NODE_ENV === 'production'
            ? 'Erro interno do servidor.'
            : err.message || 'Erro interno do servidor.';

    return res.status(status).json({ error: message });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
