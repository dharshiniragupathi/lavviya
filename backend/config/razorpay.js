import Razorpay from 'razorpay';
import env from './env.js';
import { ApiError } from '../utils/ApiError.js';

let razorpayInstance = null;

/**
 * Returns a configured Razorpay SDK instance using server-side env keys.
 */
export const getRazorpayClient = () => {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(
      500,
      'Razorpay API keys are not configured on the server'
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }

  return razorpayInstance;
};
