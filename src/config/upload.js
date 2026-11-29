const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIME_TO_EXT = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

function createUploader(subfolder, maxSizeMb) {
    const uploadDir = path.join(__dirname, '..', 'uploads', subfolder);
    fs.mkdirSync(uploadDir, { recursive: true });

    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
            const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
            const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
            cb(null, `${uniqueSuffix}${ext}`);
        }
    });

    const fileFilter = (req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Formato de imagem inválido. Use apenas JPG, PNG ou WEBP.'));
        }
    };

    return multer({
        storage,
        fileFilter,
        limits: { fileSize: maxSizeMb * 1024 * 1024 }
    });
}

function removeLocalUpload(relativeUrl) {
    if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
    const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
    const targetPath = path.resolve(__dirname, '..', relativeUrl.replace(/^\//, ''));
    if (!targetPath.startsWith(uploadsRoot)) return;

    fs.unlink(targetPath, () => {});
}

const uploadArtworkImage = createUploader('artworks', 5);
const uploadAvatarImage = createUploader('avatars', 2);

module.exports = {
    uploadArtworkImage,
    uploadAvatarImage,
    removeLocalUpload
};
