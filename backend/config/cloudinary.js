const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const CLOUDINARY_FOLDER = 'real_estate_marketplace/properties';

/**
 * Upload an image buffer directly to Cloudinary inside an isolated folder.
 * Returns the secure HTTPS URL so no base64 images are ever saved to MongoDB.
 * @param {Buffer} fileBuffer
 * @param {string} originalName
 * @returns {Promise<string>}
 */
const uploadBufferToCloudinary = (fileBuffer, originalName = 'property-image') => {
  return new Promise((resolve, reject) => {
    const cleanBase = originalName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        public_id: `${Date.now()}_${cleanBase}`,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    stream.end(fileBuffer);
  });
};

module.exports = {
  cloudinary,
  CLOUDINARY_FOLDER,
  uploadBufferToCloudinary,
};
