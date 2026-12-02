import {
  addCustomerAddress,
  deleteCustomerAddress,
  getCustomerOrders,
  updateCustomerAddress,
  updateCustomerProfile,
} from '../services/accountService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const patchProfile = asyncHandler(async (req, res) => {
  const user = await updateCustomerProfile(req.user._id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
});

export const createAddress = asyncHandler(async (req, res) => {
  const user = await addCustomerAddress(req.user._id, req.body || {});
  res.status(201).json({
    success: true,
    message: 'Address saved successfully',
    data: { user },
  });
});

export const editAddress = asyncHandler(async (req, res) => {
  const user = await updateCustomerAddress(
    req.user._id,
    req.params.addressId,
    req.body || {}
  );
  res.status(200).json({
    success: true,
    message: 'Address updated successfully',
    data: { user },
  });
});

export const removeAddress = asyncHandler(async (req, res) => {
  const user = await deleteCustomerAddress(req.user._id, req.params.addressId);
  res.status(200).json({
    success: true,
    message: 'Address deleted successfully',
    data: { user },
  });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await getCustomerOrders(req.user._id);
  res.status(200).json({
    success: true,
    data: { orders },
  });
});

