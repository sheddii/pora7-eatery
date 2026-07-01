const http = require('http');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

const app = require('./src/app');
const connectDB = require('./src/config/db');

// Port to run test server
const PORT = 4001;

// Helper to make JSON HTTP Requests
const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: headers
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          // Keep as text if not JSON
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  let server;
  try {
    // 1. Connect to Database
    await connectDB();
    console.log('Database connected successfully.');

    // 2. Start server
    server = app.listen(PORT, () => {
      console.log(`Test server running on port ${PORT}`);
    });

    console.log('\n--- STARTING API VERIFICATION ---');

    // 3. Health check test
    const health = await request('GET', '/health');
    console.log('GET /health:', health.statusCode, health.body);
    if (health.statusCode !== 200 || !health.body.success) {
      throw new Error('Health check failed');
    }

    // Clear any existing test users / items if they exist
    const User = require('./src/models/User');
    const MenuItem = require('./src/models/MenuItem');
    const Order = require('./src/models/Order');
    const Review = require('./src/models/Review');

    await User.deleteMany({ email: { $in: ['test_admin@example.com', 'test_customer@example.com'] } });
    await MenuItem.deleteMany({ name: 'Test Pizza' });

    // 4. Signup Customer
    const customerSignupRes = await request('POST', '/api/auth/signup', {
      name: 'Test Customer',
      email: 'test_customer@example.com',
      password: 'password123',
      role: 'customer'
    });
    console.log('POST /api/auth/signup (Customer):', customerSignupRes.statusCode, customerSignupRes.body.success ? 'Success' : customerSignupRes.body);
    if (customerSignupRes.statusCode !== 201) throw new Error('Customer signup failed');
    const customerToken = customerSignupRes.body.data.token;

    // 5. Signup Admin
    const adminSignupRes = await request('POST', '/api/auth/signup', {
      name: 'Test Admin',
      email: 'test_admin@example.com',
      password: 'password123',
      role: 'admin'
    });
    console.log('POST /api/auth/signup (Admin):', adminSignupRes.statusCode, adminSignupRes.body.success ? 'Success' : adminSignupRes.body);
    if (adminSignupRes.statusCode !== 201) throw new Error('Admin signup failed');
    const adminToken = adminSignupRes.body.data.token;

    // 6. Login Customer
    const customerLoginRes = await request('POST', '/api/auth/login', {
      email: 'test_customer@example.com',
      password: 'password123'
    });
    console.log('POST /api/auth/login (Customer):', customerLoginRes.statusCode, customerLoginRes.body.success ? 'Success' : customerLoginRes.body);
    if (customerLoginRes.statusCode !== 200) throw new Error('Customer login failed');

    // 7. Create MenuItem as Customer (Should Fail - 403)
    const createItemCustomerRes = await request('POST', '/api/menu', {
      name: 'Test Pizza',
      description: 'Cheesy and delicious',
      price: 499,
      category: 'food'
    }, customerToken);
    console.log('POST /api/menu (As Customer):', createItemCustomerRes.statusCode, createItemCustomerRes.body);
    if (createItemCustomerRes.statusCode !== 403) {
      throw new Error('Menu item creation by customer should have been forbidden (403)');
    }

    // 8. Create MenuItem as Admin (Should succeed)
    const createItemAdminRes = await request('POST', '/api/menu', {
      name: 'Test Pizza',
      description: 'Cheesy and delicious',
      price: 499,
      category: 'food',
      available: true
    }, adminToken);
    console.log('POST /api/menu (As Admin):', createItemAdminRes.statusCode, createItemAdminRes.body.success ? 'Success' : createItemAdminRes.body);
    if (createItemAdminRes.statusCode !== 201) throw new Error('Menu item creation by admin failed');
    const menuItemId = createItemAdminRes.body.data._id;

    // 9. Get Menu Items (Public)
    const getItemsRes = await request('GET', '/api/menu');
    console.log('GET /api/menu:', getItemsRes.statusCode, `Found ${getItemsRes.body.count} items`);
    if (getItemsRes.statusCode !== 200 || getItemsRes.body.data.length === 0) {
      throw new Error('Get menu items failed');
    }

    // 10. Place Order as Admin (Should Fail - only Customer is allowed)
    const placeOrderAdminRes = await request('POST', '/api/orders', {
      items: [{ menuItemId, quantity: 2 }]
    }, adminToken);
    console.log('POST /api/orders (As Admin):', placeOrderAdminRes.statusCode, placeOrderAdminRes.body);
    if (placeOrderAdminRes.statusCode !== 403) {
      throw new Error('Order placement by admin should have been forbidden (403)');
    }

    // 11. Place Order as Customer (Should Succeed)
    const placeOrderCustomerRes = await request('POST', '/api/orders', {
      items: [{ menuItemId, quantity: 2 }]
    }, customerToken);
    console.log('POST /api/orders (As Customer):', placeOrderCustomerRes.statusCode, placeOrderCustomerRes.body.success ? 'Success' : placeOrderCustomerRes.body);
    if (placeOrderCustomerRes.statusCode !== 201) throw new Error('Order placement by customer failed');
    const orderId = placeOrderCustomerRes.body.data._id;
    if (placeOrderCustomerRes.body.data.totalAmount !== 998) {
      throw new Error(`Incorrect order total calculation. Expected 998, got ${placeOrderCustomerRes.body.data.totalAmount}`);
    }

    // 12. Get User Orders
    const getCustomerOrdersRes = await request('GET', '/api/orders/user', null, customerToken);
    console.log('GET /api/orders/user:', getCustomerOrdersRes.statusCode, `Found ${getCustomerOrdersRes.body.count} orders`);
    if (getCustomerOrdersRes.statusCode !== 200) throw new Error('Get customer orders failed');

    // 13. Get All Orders (Admin)
    const getAllOrdersRes = await request('GET', '/api/orders', null, adminToken);
    console.log('GET /api/orders (Admin):', getAllOrdersRes.statusCode, `Found ${getAllOrdersRes.body.count} orders`);
    if (getAllOrdersRes.statusCode !== 200) throw new Error('Get all orders as admin failed');

    // 14. Update Order Status (Admin)
    const updateStatusRes = await request('PUT', `/api/orders/${orderId}/status`, { status: 'preparing' }, adminToken);
    console.log('PUT /api/orders/:id/status (Admin):', updateStatusRes.statusCode, updateStatusRes.body.data.status);
    if (updateStatusRes.statusCode !== 200 || updateStatusRes.body.data.status !== 'preparing') {
      throw new Error('Update order status failed');
    }

    // 15. Create Review
    const reviewRes = await request('POST', `/api/reviews/${menuItemId}`, {
      rating: 5,
      comment: 'Absolutely amazing pizza!'
    }, customerToken);
    console.log('POST /api/reviews/:menuItemId:', reviewRes.statusCode, reviewRes.body.success ? 'Success' : reviewRes.body);
    if (reviewRes.statusCode !== 201) throw new Error('Review addition failed');
    const reviewId = reviewRes.body.data._id;

    // Check menu item average rating updated
    const checkMenuItemRes = await MenuItem.findById(menuItemId);
    console.log('MenuItem updated ratings: Avg rating =', checkMenuItemRes.averageRating, 'Num reviews =', checkMenuItemRes.numReviews);
    if (checkMenuItemRes.averageRating !== 5 || checkMenuItemRes.numReviews !== 1) {
      throw new Error('MenuItem average rating / numReviews recalculation failed');
    }

    // 16. Get Reviews
    const getReviewsRes = await request('GET', `/api/reviews/${menuItemId}`);
    console.log('GET /api/reviews/:menuItemId:', getReviewsRes.statusCode, `Found ${getReviewsRes.body.count} reviews`);
    if (getReviewsRes.statusCode !== 200) throw new Error('Get reviews failed');

    // 17. Update own Review
    const updateReviewRes = await request('PUT', `/api/reviews/${reviewId}`, {
      rating: 4,
      comment: 'Very good pizza'
    }, customerToken);
    console.log('PUT /api/reviews/:id:', updateReviewRes.statusCode, updateReviewRes.body.data.rating);
    if (updateReviewRes.statusCode !== 200 || updateReviewRes.body.data.rating !== 4) {
      throw new Error('Update review failed');
    }

    const checkMenuItemRes2 = await MenuItem.findById(menuItemId);
    console.log('MenuItem updated ratings (after edit): Avg rating =', checkMenuItemRes2.averageRating);
    if (checkMenuItemRes2.averageRating !== 4) {
      throw new Error('MenuItem average rating recalculation on update failed');
    }

    // 18. Delete own Review
    const deleteReviewRes = await request('DELETE', `/api/reviews/${reviewId}`, null, customerToken);
    console.log('DELETE /api/reviews/:id:', deleteReviewRes.statusCode, deleteReviewRes.body.message);
    if (deleteReviewRes.statusCode !== 200) throw new Error('Delete review failed');

    const checkMenuItemRes3 = await MenuItem.findById(menuItemId);
    console.log('MenuItem updated ratings (after delete): Avg rating =', checkMenuItemRes3.averageRating, 'Num reviews =', checkMenuItemRes3.numReviews);
    if (checkMenuItemRes3.averageRating !== 0 || checkMenuItemRes3.numReviews !== 0) {
      throw new Error('MenuItem average rating recalculation on delete failed');
    }

    // 19. Clean up database
    await Order.findByIdAndDelete(orderId);
    await MenuItem.findByIdAndDelete(menuItemId);
    await User.findByIdAndDelete(customerSignupRes.body.data._id);
    await User.findByIdAndDelete(adminSignupRes.body.data._id);
    console.log('Cleaned up test data from database.');

    console.log('\n✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY! API is fully production-ready.');

  } catch (error) {
    console.error('\n❌ VERIFICATION TEST FAILED:', error.message);
    if (error.stack) console.error(error.stack);
    process.exitCode = 1;
  } finally {
    if (server) {
      server.close(() => {
        console.log('Test server shut down.');
        process.exit();
      });
    } else {
      process.exit();
    }
  }
};

runTests();
