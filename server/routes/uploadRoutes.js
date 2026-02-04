const express = require('express');
const router = express.Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');
const { protect } = require('../middleware/auth');

// Check Cloudinary Config
const hasCloudinary = process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET;

let storage;
let materialStorage;

if (hasCloudinary) {
    storage = new CloudinaryStorage({
        cloudinary: cloudinary,
        params: async (req, file) => {
            return {
                folder: 'lms_proctoring_snapshots',
                allowed_formats: ['jpg', 'png'],
            };
        },
    });

    materialStorage = new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
            folder: 'lms_course_materials',
            resource_type: 'auto',
            allowed_formats: ['jpg', 'png', 'pdf', 'mp4'],
        },
    });
} else {
    // Local Fallback
    const path = require('path');
    const fs = require('fs');

    // Ensure dir exists
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir);
    }

    const diskStorage = multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
        }
    });

    storage = diskStorage;
    materialStorage = diskStorage;
}

const upload = multer({ storage: storage });
const uploadMaterial = multer({ storage: materialStorage });

// POST /api/upload/snapshot
router.post('/snapshot', protect, upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No image uploaded' });
    }

    // Handle local vs cloudinary response
    let url = req.file.path;
    if (!hasCloudinary) {
        // Construct full URL for local file
        const filename = req.file.filename;
        url = `${req.protocol}://${req.get('host')}/uploads/${filename}`;
    }

    res.json({
        message: 'Snapshot uploaded',
        url: url,
        public_id: req.file.filename
    });
});

// POST /api/upload/material
router.post('/material', protect, uploadMaterial.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    let url = req.file.path;
    if (!hasCloudinary) {
        const filename = req.file.filename;
        url = `${req.protocol}://${req.get('host')}/uploads/${filename}`;
    }

    res.json({
        message: 'Material uploaded',
        url: url,
        public_id: req.file.filename,
        format: req.file.mimetype // Fallback format
    });
});

module.exports = router;
