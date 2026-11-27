const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadsRoot = path.join(__dirname, '..', 'uploads');

const saveLocally = async (buffer, originalName, folder = 'general') => {
  const targetDir = path.join(uploadsRoot, folder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const safeExt = path.extname(originalName).toLowerCase() || '';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  const fullPath = path.join(targetDir, uniqueName);
  await fs.promises.writeFile(fullPath, buffer);
  return {
    url: `/uploads/${folder}/${uniqueName}`,
    publicId: `local:${folder}/${uniqueName}`,
  };
};

const uploadFile = async (file, folder = 'smarthire', resourceType = 'auto') => {
  if (!file || !file.buffer) {
    throw new Error('No file buffer provided for upload');
  }

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `smarthire/${folder}`,
          resource_type: resourceType,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      uploadStream.end(file.buffer);
    });
  }

  return saveLocally(file.buffer, file.originalname, folder);
};

const deleteFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const relPath = publicId.replace('local:', '');
    const fullPath = path.join(uploadsRoot, relPath);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
    return;
  }

  if (isCloudinaryConfigured) {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }).catch(() => {});
  }
};

module.exports = {
  uploadFile,
  deleteFile,
};
