import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

/**
 * Configures the Cloudinary SDK from validated environment variables.
 */
export const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });

  return cloudinary;
};

const isPlaceholderValue = (value = '') =>
  !value || /^your_|replace_with/i.test(value);

/**
 * Returns non-sensitive Cloudinary configuration status for health reporting.
 */
export const getCloudinaryStatus = () => {
  const configured =
    !isPlaceholderValue(env.cloudinary.cloudName) &&
    !isPlaceholderValue(env.cloudinary.apiKey) &&
    !isPlaceholderValue(env.cloudinary.apiSecret);

  return {
    configured,
    cloudName: env.cloudinary.cloudName || null,
    folder: env.cloudinary.folder,
  };
};

export default cloudinary;
