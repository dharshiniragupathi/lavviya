import Order from '../models/Order.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const PHONE_REGEX = /^[+]?[0-9\s-]{8,16}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const validateAddressFields = (address = {}) => {
  const errors = [];
  if (!address.recipientName || String(address.recipientName).trim().length < 2) {
    errors.push({ field: 'recipientName', message: 'Recipient name is required' });
  }
  if (!address.phone || !PHONE_REGEX.test(String(address.phone).trim())) {
    errors.push({ field: 'phone', message: 'Valid phone number is required' });
  }
  if (!address.line1 || String(address.line1).trim().length < 4) {
    errors.push({ field: 'line1', message: 'Street address is required' });
  }
  if (!address.city || String(address.city).trim().length < 2) {
    errors.push({ field: 'city', message: 'City is required' });
  }
  if (!address.state || String(address.state).trim().length < 2) {
    errors.push({ field: 'state', message: 'State is required' });
  }
  if (!address.postalCode || !PINCODE_REGEX.test(String(address.postalCode).trim())) {
    errors.push({
      field: 'postalCode',
      message: 'Please provide a valid 6-digit pincode',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0].message, errors);
  }

  return {
    label: address.label ? String(address.label).trim() : 'Home',
    recipientName: String(address.recipientName).trim(),
    phone: String(address.phone).trim(),
    line1: String(address.line1).trim(),
    line2: address.line2 ? String(address.line2).trim() : '',
    city: String(address.city).trim(),
    state: String(address.state).trim(),
    postalCode: String(address.postalCode).trim(),
    country: address.country ? String(address.country).trim() : 'India',
    isDefault: Boolean(address.isDefault),
  };
};

export const updateCustomerProfile = async (userId, { name, phone }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (trimmedName.length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters');
    }
    user.name = trimmedName;
  }

  if (phone !== undefined) {
    const trimmedPhone = String(phone).trim();
    if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
      throw new ApiError(400, 'Please provide a valid phone number');
    }
    user.phone = trimmedPhone || undefined;
  }

  await user.save();
  return user.toSafeObject();
};

export const addCustomerAddress = async (userId, rawAddress) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const normalized = validateAddressFields(rawAddress);
  if (user.addresses.length === 0) {
    normalized.isDefault = true;
  }
  if (normalized.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  user.addresses.push(normalized);
  await user.save();
  return user.toSafeObject();
};

export const updateCustomerAddress = async (userId, addressId, rawAddress) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const target = user.addresses.id(addressId);
  if (!target) {
    throw new ApiError(404, 'Address not found');
  }

  const normalized = validateAddressFields({
    ...target.toObject(),
    ...rawAddress,
  });

  if (normalized.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  Object.assign(target, normalized);
  if (!user.addresses.some((addr) => addr.isDefault) && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return user.toSafeObject();
};

export const deleteCustomerAddress = async (userId, addressId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const target = user.addresses.id(addressId);
  if (!target) {
    throw new ApiError(404, 'Address not found');
  }

  const wasDefault = target.isDefault;
  target.deleteOne();

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return user.toSafeObject();
};

export const getCustomerOrders = async (userId) => {
  return Order.find({
    customer: userId,
    reservationStatus: { $ne: 'expired' },
  })
    .sort({ createdAt: -1 })
    .lean();
};

