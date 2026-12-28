import SiteSettings from '../models/SiteSettings.js';
import { logActivity } from '../utils/activityLogger.js';

async function getOrCreateSettings() {
  let settings = await SiteSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await SiteSettings.create({ key: 'default' });
  }
  return settings;
}

export async function getPublicContactInfo(_req, res, next) {
  try {
    const contact = await getOrCreateSettings();
    res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function updatePublicContactInfo(req, res, next) {
  try {
    const {
      campusLocation,
      campusLocationAm,
      phone,
      email,
      officeHours,
      officeHoursAm,
    } = req.body;

    if (!campusLocation || !phone || !email || !officeHours) {
      return res.status(400).json({
        message: 'Campus location, phone, email, and office hours are required',
      });
    }

    const settings = await getOrCreateSettings();
    settings.campusLocation = String(campusLocation).trim();
    if (campusLocationAm !== undefined) settings.campusLocationAm = String(campusLocationAm).trim();
    settings.phone = String(phone).trim();
    settings.email = String(email).trim();
    settings.officeHours = String(officeHours).trim();
    if (officeHoursAm !== undefined) settings.officeHoursAm = String(officeHoursAm).trim();
    settings.updatedBy = req.user._id;
    settings.updatedAt = new Date();
    await settings.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_CONTACT_INFO',
      entityType: 'SiteSettings',
      entityId: settings._id,
      description: 'Updated public kindergarten contact information',
    });

    res.json({
      contact: settings,
      message: 'Public contact information updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}
