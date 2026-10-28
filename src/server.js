require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const artworkRoutes = require('./routes/artworkRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const path = require('path');

connectDB();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'resources', 'views')));
app.use('/assets', express.static(path.join(__dirname, 'resources', 'assets')));

app.use('/api/artworks', artworkRoutes);
app.use('/api/users', userRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});