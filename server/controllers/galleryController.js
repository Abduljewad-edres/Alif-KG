import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import GalleryImage from '../models/GalleryImage.js';
import { logActivity } from '../utils/activityLogger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function listGalleryImages(_req, res, next) {
  try {
    const images = await GalleryImage.find().sort({ createdAt: -1 });
    res.json({ images });
  } catch (err) {
    next(err);
  }
}

export async function addGalleryImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select an image file to upload' });
    }

    const imageUrl = `/uploads/gallery/${req.file.filename}`;
    const { title = '', titleAm = '', description = '' } = req.body;

    const image = await GalleryImage.create({
      imageUrl,
      title: String(title).trim(),
      titleAm: String(titleAm).trim(),
      description: String(description).trim(),
      uploadedBy: req.user._id,
    });

    await logActivity({
      userId: req.user._id,
      action: 'ADD_GALLERY_IMAGE',
      entityType: 'GalleryImage',
      entityId: image._id,
      description: `Added student gallery photo${image.title ? `: ${image.title}` : ''}`,
    });

    res.status(201).json({
      image,
      message: 'Photo added to public home page gallery.',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteGalleryImage(req, res, next) {
  try {
    const image = await GalleryImage.findById(req.params.id);
    if (!image) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    if (image.imageUrl && image.imageUrl.startsWith('/uploads/gallery/')) {
      const filename = path.basename(image.imageUrl);
      const filePath = path.join(__dirname, '..', 'uploads', 'gallery', filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await GalleryImage.findByIdAndDelete(image._id);

    await logActivity({
      userId: req.user._id,
      action: 'DELETE_GALLERY_IMAGE',
      entityType: 'GalleryImage',
      entityId: image._id,
      description: `Removed student gallery photo${image.title ? `: ${image.title}` : ''}`,
    });

    res.json({ message: 'Photo removed from public gallery.' });
  } catch (err) {
    next(err);
  }
}
