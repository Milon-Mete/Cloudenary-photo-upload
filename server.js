// server.js
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const cors = require('cors');
const streamifier = require('streamifier'); // Helper to upload buffer directly

const app = express();
app.use(cors());
app.use(express.json());

// 1. Cloudinary Config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// 2. Multer Config (Use Memory Storage - Faster & No cleanup needed)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// 3. The Optimized Upload Route
app.post('/api/upload', upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    // Create a stream to upload directly from RAM to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
        {
            folder: "ecommerce_products",
            // --- OPTIMIZATION SETTINGS ---
            transformation: [
                { width: 1000, crop: "limit" }, // Resize: Max 1000px wide
                { quality: "auto" },            // Quality: Smart compression
                { fetch_format: "auto" }        // Format: WebP/AVIF auto-switch
            ]
        },
        (error, result) => {
            if (error) return res.status(500).json({ error: error.message });
            
            // Success! Send back the optimized URL
            res.json({
                url: result.secure_url,
                width: result.width,
                format: result.format,
                bytes: result.bytes
            });
        }
    );

    // Pipe the file buffer into the stream
    streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));