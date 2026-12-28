import mongoose from 'mongoose';

const galleryImageSchema = new mongoose.Schema({
  imageUrl: {
    type: String,
    required: [true, 'Image file is required'],
    trim: true,
  },
  title: {
    type: String,
    default: '',
    trim: true,
  },
  titleAm: {
    type: String,
    default: '',
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const GalleryImage = mongoose.model('GalleryImage', galleryImageSchema);
export default GalleryImage;
