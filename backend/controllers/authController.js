import {
  loginUser,
  logoutUser,
  registerCustomer,
} from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerCustomer(req.validatedBody);
  res.status(201).json({
    success: true,
    message: 'Customer account registered successfully',
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.validatedBody);
  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: result,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
    },
  });
});
