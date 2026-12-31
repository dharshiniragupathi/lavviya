import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import env from '../config/env.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { hashPassword } from '../services/authService.js';
import { verifyCloudinaryConnection } from '../services/cloudinaryService.js';

// Minimal valid 1x1 PNG buffer for real Cloudinary upload/replace/delete tests
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8N8AAAAASUVORK5CYII=';

const createPngBlob = () =>
  new Blob([Buffer.from(TINY_PNG_BASE64, 'base64')], { type: 'image/png' });

let mongoServer;
let httpServer;
let baseUrl;

let customerToken;
let customerId;
let adminToken;
let kurtiCategoryId;
let coordCategoryId;
let createdProductId;
let createdProductSlug;
let uploadedPublicId;

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, options);
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
};

describe('LAAVIYA Backend Architecture & API Integration Suite', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri(), { dbName: 'laaviya_test' });

    await Promise.all([
      User.syncIndexes(),
      Category.syncIndexes(),
      Product.syncIndexes(),
      Order.syncIndexes(),
      Payment.syncIndexes(),
      Coupon.syncIndexes(),
    ]);

    await new Promise((resolve) => {
      httpServer = app.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await mongoose.connection.close();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('verifies Cloudinary live ping and health endpoint', async () => {
    const pingOk = await verifyCloudinaryConnection();
    assert.equal(pingOk, true);

    const { status, data } = await apiRequest('/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.services.database.status, 'connected');
    assert.equal(data.services.cloudinary.configured, true);
  });

  it('blocks customers from registering as admin and registers normal customer securely', async () => {
    const blocked = await apiRequest('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password#123',
        role: 'admin',
      }),
    });
    assert.equal(blocked.status, 403);

    const reg = await apiRequest('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Sharma',
        email: 'ananya@example.com',
        phone: '+919876543211',
        password: 'Password#123',
      }),
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.data.user.role, 'customer');
    assert.equal(reg.data.data.user.passwordHash, undefined);
    assert.ok(reg.data.data.token);

    customerToken = reg.data.data.token;
    customerId = reg.data.data.user.id;
  });

  it('authenticates seeded admin, enforces logout token revocation, and protects admin routes', async () => {
    const adminPasswordHash = await hashPassword('AdminPass#2026');
    await User.create({
      name: 'LAAVIYA Test Admin',
      email: 'testadmin@laaviya.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      accountStatus: 'active',
    });

    const badLogin = await apiRequest('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testadmin@laaviya.com',
        password: 'WrongPassword',
      }),
    });
    assert.equal(badLogin.status, 401);

    const adminLogin = await apiRequest('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testadmin@laaviya.com',
        password: 'AdminPass#2026',
      }),
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.data.user.role, 'admin');
    adminToken = adminLogin.data.data.token;

    // Unauthenticated & customer authorization checks
    const unauthRes = await apiRequest('/admin/categories', { method: 'POST' });
    assert.equal(unauthRes.status, 401);

    const customerBlocked = await apiRequest('/admin/categories', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Unauthorized Category' }),
    });
    assert.equal(customerBlocked.status, 403);

    // Logout revokes customer token
    const logoutRes = await apiRequest('/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(logoutRes.status, 200);

    const revokedMe = await apiRequest('/auth/me', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(revokedMe.status, 401);
  });

  it('creates and retrieves categories with distinct attribute schemas', async () => {
    const cat1 = await apiRequest('/admin/categories', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Kurtis',
        description: 'Handcrafted Indian kurtis',
        displayOrder: 1,
        attributeSchema: [
          {
            key: 'kurtaLength',
            label: 'Kurta Length',
            type: 'select',
            options: ['Knee-Length', 'Calf-Length'],
            required: true,
          },
        ],
      }),
    });
    assert.equal(cat1.status, 201);
    kurtiCategoryId = cat1.data.data.category._id;

    const cat2 = await apiRequest('/admin/categories', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Co-ord Sets',
        description: 'Contemporary coordinated sets',
        displayOrder: 2,
        attributeSchema: [
          {
            key: 'pieceCount',
            label: 'Piece Count',
            type: 'select',
            options: ['2-Piece Set'],
            required: true,
          },
        ],
      }),
    });
    assert.equal(cat2.status, 201);
    coordCategoryId = cat2.data.data.category._id;

    const listRes = await apiRequest('/categories?withCounts=true');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.count, 2);
    assert.equal(listRes.data.data.categories[0].slug, 'kurtis');
  });

  it('creates a product with live Cloudinary multipart image upload, retrieves, filters, updates, replaces image, and deactivates/deletes', async () => {
    const form = new FormData();
    form.append('name', 'Sandstone Chikankari Kurti');
    form.append(
      'description',
      'Breathable cotton kurti with delicate tonal embroidery.'
    );
    form.append('category', kurtiCategoryId);
    form.append('sellingPrice', '2490');
    form.append('originalPrice', '2990');
    form.append('sku', 'LAA-KRT-TEST-01');
    form.append('isFeatured', 'true');
    form.append('isNewArrival', 'true');
    form.append(
      'variants',
      JSON.stringify([
        {
          sku: 'LAA-KRT-TEST-01-S',
          size: 'S',
          colour: { name: 'Soft Sand', hex: '#E7D8C6' },
          stockQuantity: 10,
        },
        {
          sku: 'LAA-KRT-TEST-01-M',
          size: 'M',
          colour: { name: 'Deep Chocolate Brown', hex: '#301A0D' },
          stockQuantity: 5,
        },
      ])
    );
    form.append(
      'fabricDetails',
      JSON.stringify({ fabric: '100% Mulmul Cotton', lining: 'Cotton Voile' })
    );
    form.append(
      'careInstructions',
      JSON.stringify(['Hand wash cold', 'Dry in shade'])
    );
    form.append(
      'attributes',
      JSON.stringify({ kurtaLength: 'Calf-Length', sleeveLength: 'Three-Quarter' })
    );
    form.append('images', createPngBlob(), 'kurti-front.png');

    const createRes = await apiRequest('/admin/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    assert.equal(createRes.status, 201);

    const product = createRes.data.data.product;
    createdProductId = product._id;
    createdProductSlug = product.slug;
    assert.equal(product.totalStock, 15);
    assert.equal(product.images.length, 1);
    assert.ok(product.images[0].url.startsWith('https://'));
    assert.ok(product.images[0].publicId);
    assert.ok(product.images[0].previewUrl);
    assert.ok(product.images[0].thumbnailUrl);
    uploadedPublicId = product.images[0].publicId;

    // Product listing with search, category, size, and price filter
    const queryRes = await apiRequest(
      '/products?category=kurtis&search=Chikankari&size=S&minPrice=2000&maxPrice=3000&sort=price_asc&page=1&limit=5'
    );
    assert.equal(queryRes.status, 200);
    assert.equal(queryRes.data.data.products.length, 1);
    assert.equal(queryRes.data.data.pagination.total, 1);

    // Slug detail retrieval
    const detailRes = await apiRequest(`/products/${createdProductSlug}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.data.product.sku, 'LAA-KRT-TEST-01');
    assert.equal(
      detailRes.data.data.product.attributes.kurtaLength,
      'Calf-Length'
    );

    // Product update
    const updateRes = await apiRequest(`/admin/products/${createdProductId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sellingPrice: 2350,
        isFeatured: false,
      }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.data.product.sellingPrice, 2350);
    assert.equal(updateRes.data.data.product.isFeatured, false);

    // Live Cloudinary image replacement
    const replaceForm = new FormData();
    replaceForm.append('oldPublicId', uploadedPublicId);
    replaceForm.append('image', createPngBlob(), 'kurti-updated.png');

    const replaceRes = await apiRequest(
      `/admin/products/${createdProductId}/images/replace`,
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: replaceForm,
      }
    );
    assert.equal(replaceRes.status, 200);
    const newPublicId = replaceRes.data.data.product.images[0].publicId;
    assert.notEqual(newPublicId, uploadedPublicId);

    // Soft deactivation
    const deactivateRes = await apiRequest(
      `/admin/products/${createdProductId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.data.data.mode, 'deactivated');

    const hiddenRes = await apiRequest(`/products/${createdProductSlug}`);
    assert.equal(hiddenRes.status, 404);

    // Permanent deletion + Cloudinary cleanup
    const permanentRes = await apiRequest(
      `/admin/products/${createdProductId}?permanent=true`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(permanentRes.status, 200);
    assert.equal(permanentRes.data.data.mode, 'deleted');
    assert.equal(permanentRes.data.data.deletedImagesCount, 1);
  });

  it('validates Cart, Order snapshots, Payment strictness (no card/CVV), and Coupon schemas', async () => {
    const product = await Product.create({
      name: 'Mocha Co-ord Set',
      description: 'Relaxed two-piece linen co-ord set.',
      category: coordCategoryId,
      sellingPrice: 3600,
      originalPrice: 4100,
      sku: 'LAA-CRD-TEST-01',
      variants: [
        {
          sku: 'LAA-CRD-TEST-01-M',
          size: 'M',
          colour: { name: 'Muted Mocha', hex: '#76513A' },
          stockQuantity: 6,
        },
      ],
    });

    const cart = await Cart.create({
      user: customerId,
      items: [
        {
          product: product._id,
          variantSku: 'LAA-CRD-TEST-01-M',
          size: 'M',
          colourName: 'Muted Mocha',
          quantity: 2,
          unitPrice: 3600,
        },
      ],
    });
    assert.equal(cart.subtotal, 7200);
    assert.equal(cart.totalAmount, 7200);

    const order = await Order.create({
      orderNumber: 'LAA-20261127-1001',
      customer: customerId,
      customerSnapshot: {
        name: 'Ananya Sharma',
        email: 'ananya@example.com',
        phone: '+919876543211',
      },
      deliveryAddressSnapshot: {
        recipientName: 'Ananya Sharma',
        phone: '+919876543211',
        line1: '14 Indiranagar 100ft Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      items: [
        {
          product: product._id,
          productName: product.name,
          productSlug: product.slug,
          productSku: product.sku,
          variantSku: 'LAA-CRD-TEST-01-M',
          variantDetails: {
            size: 'M',
            colourName: 'Muted Mocha',
            colourHex: '#76513A',
          },
          quantity: 2,
          priceAtPurchase: 3600,
          originalPriceAtPurchase: 4100,
          lineTotal: 7200,
        },
      ],
      subtotal: 7200,
      shippingAmount: 0,
      discount: { code: null, amount: 0 },
      totalAmount: 7200,
    });
    assert.equal(order.orderStatus, 'placed');

    // Verify Payment schema strictly rejects unpermitted card/CVV fields
    await assert.rejects(
      () =>
        Payment.create({
          internalPaymentRef: 'PAY-LAA-001',
          order: order._id,
          user: customerId,
          razorpayOrderId: 'order_rzp_123',
          amount: 7200,
          cardNumber: '4111111111111111',
          cvv: '123',
        }),
      /StrictModeError/
    );

    const validPayment = await Payment.create({
      internalPaymentRef: 'PAY-LAA-001',
      order: order._id,
      user: customerId,
      razorpayOrderId: 'order_rzp_123',
      razorpayPaymentId: 'pay_rzp_456',
      amount: 7200,
      currency: 'INR',
      paymentStatus: 'captured',
      verifiedAt: new Date(),
    });
    assert.equal(validPayment.currency, 'INR');

    const now = new Date();
    const coupon = await Coupon.create({
      code: 'WELCOME15',
      discountType: 'percentage',
      discountValue: 15,
      startsAt: now,
      expiresAt: new Date(now.getTime() + 86400000),
    });
    assert.equal(coupon.code, 'WELCOME15');
  });

  it('verifies Razorpay webhook HMAC-SHA256 signatures, rejects invalid ones, and handles duplicate events idempotently', async () => {
    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_rzp_456',
            order_id: 'order_rzp_123',
            status: 'captured',
          },
        },
      },
    });

    const invalidRes = await apiRequest('/v1/payments/razorpay/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': '0'.repeat(64),
      },
      body: payload,
    });
    assert.equal(invalidRes.status, 400);

    const validSig = crypto
      .createHmac('sha256', env.razorpay.webhookSecret)
      .update(Buffer.from(payload, 'utf8'))
      .digest('hex');

    const validRes = await apiRequest('/v1/payments/razorpay/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      body: payload,
    });
    assert.equal(validRes.status, 200);
    assert.equal(validRes.data.success, true);

    // Modified payload with original signature must be rejected (400)
    const modifiedPayload = payload.replace('pay_rzp_456', 'pay_rzp_tampered');
    const modifiedRes = await apiRequest('/v1/payments/razorpay/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      body: modifiedPayload,
    });
    assert.equal(modifiedRes.status, 400);

    // Duplicate webhook event must also succeed idempotently
    const dupRes = await apiRequest('/v1/payments/razorpay/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      body: payload,
    });
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.data.success, true);

    // payment.failed event with valid signature must succeed (200)
    const failedPayload = JSON.stringify({
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: 'pay_rzp_fail_1',
            order_id: 'order_rzp_123',
            error_description: 'Insufficient funds',
          },
        },
      },
    });
    const failedSig = crypto
      .createHmac('sha256', env.razorpay.webhookSecret)
      .update(Buffer.from(failedPayload, 'utf8'))
      .digest('hex');
    const failedRes = await apiRequest('/v1/payments/razorpay/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': failedSig,
      },
      body: failedPayload,
    });
    assert.equal(failedRes.status, 200);
    assert.equal(failedRes.data.success, true);
  });
});
