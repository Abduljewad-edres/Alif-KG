import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'default',
    unique: true,
  },
  campusLocation: {
    type: String,
    default: 'Bole Sub-City, Addis Ababa, Ethiopia',
    trim: true,
  },
  campusLocationAm: {
    type: String,
    default: 'ቦሌ ክፍለ ከተማ፣ አዲስ አበባ፣ ኢትዮጵያ',
    trim: true,
  },
  phone: {
    type: String,
    default: '+251 911 000 001',
    trim: true,
  },
  email: {
    type: String,
    default: 'admin@alifkg.com',
    trim: true,
  },
  officeHours: {
    type: String,
    default: 'Monday – Friday, 8:00 AM – 4:30 PM',
    trim: true,
  },
  officeHoursAm: {
    type: String,
    default: 'ከሰኞ – ዓርብ፣ ከ2:00 – 10:30 (በኢትዮጵያ ሰዓት)',
    trim: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
export default SiteSettings;
