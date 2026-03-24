const axios = require('axios');
const { pool } = require('../config/db');

// ============================================
// KHALTI PAYMENT INTEGRATION
// ============================================

// @POST /api/payments/khalti/initiate
const khaltiInitiate = async (req, res) => {
  const { amount, service_id, application_id, return_url, website_url, purchase_order_name } = req.body;

  if (!amount || amount < 1000) {
    return res.status(400).json({ success: false, message: 'Minimum amount is NPR 10 (1000 paisa).' });
  }

  try {
    // Create pending payment record
    const [result] = await pool.execute(
      `INSERT INTO payments (user_id, service_id, application_id, amount, payment_method, status)
       VALUES (?, ?, ?, ?, 'khalti', 'pending')`,
      [req.user ? req.user.id : null, service_id || null, application_id || null, amount / 100]
    );
    const paymentId = result.insertId;

    // Call Khalti API
    const payload = {
      return_url: return_url || `${process.env.FRONTEND_URL}/payment/success`,
      website_url: website_url || process.env.FRONTEND_URL,
      amount: amount, // in paisa
      purchase_order_id: `RG-${paymentId}-${Date.now()}`,
      purchase_order_name: purchase_order_name || 'Recruitly Group Service',
      customer_info: req.user ? {
        name: req.user.full_name,
        email: req.user.email,
      } : undefined,
    };

    const response = await axios.post(
      `${process.env.KHALTI_BASE_URL}/epayment/initiate/`,
      payload,
      {
        headers: {
          Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const { pidx, payment_url } = response.data;

    // Update payment with pidx
    await pool.execute('UPDATE payments SET pidx = ?, status = ? WHERE id = ?', [pidx, 'initiated', paymentId]);

    res.json({
      success: true,
      payment_url,
      pidx,
      payment_id: paymentId,
    });
  } catch (err) {
    console.error('Khalti initiate error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: 'Failed to initiate Khalti payment.', error: err.response?.data });
  }
};

// @POST /api/payments/khalti/verify
const khaltiVerify = async (req, res) => {
  const { pidx } = req.body;

  if (!pidx) {
    return res.status(400).json({ success: false, message: 'pidx is required.' });
  }

  try {
    const response = await axios.post(
      `${process.env.KHALTI_BASE_URL}/epayment/lookup/`,
      { pidx },
      {
        headers: {
          Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const khaltiData = response.data;

    // Update payment in DB
    const isCompleted = khaltiData.status === 'Completed';
    const [updateResult] = await pool.execute(
      `UPDATE payments SET status = ?, transaction_id = ?, payment_details = ?, paid_at = ?
       WHERE pidx = ?`,
      [
        isCompleted ? 'completed' : 'failed',
        khaltiData.transaction_id || null,
        JSON.stringify(khaltiData),
        isCompleted ? new Date() : null,
        pidx,
      ]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (!isCompleted) {
      return res.status(400).json({ success: false, message: 'Payment not completed.', status: khaltiData.status });
    }

    res.json({
      success: true,
      message: 'Payment verified successfully.',
      transaction_id: khaltiData.transaction_id,
      amount: khaltiData.total_amount,
      status: khaltiData.status,
    });
  } catch (err) {
    console.error('Khalti verify error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: 'Failed to verify Khalti payment.' });
  }
};

// ============================================
// ESEWA PAYMENT INTEGRATION
// ============================================

// @POST /api/payments/esewa/initiate
// eSewa uses form-POST based payment, so we return the config for frontend to build the form
const esewaInitiate = async (req, res) => {
  const { amount, service_id, application_id } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid amount.' });
  }

  try {
    // Create pending payment record
    const [result] = await pool.execute(
      `INSERT INTO payments (user_id, service_id, application_id, amount, payment_method, status)
       VALUES (?, ?, ?, ?, 'esewa', 'pending')`,
      [req.user ? req.user.id : null, service_id || null, application_id || null, amount]
    );
    const paymentId = result.insertId;
    const orderId = `RG-${paymentId}-${Date.now()}`;

    // Update payment with transaction reference
    await pool.execute('UPDATE payments SET transaction_id = ?, status = ? WHERE id = ?', [orderId, 'initiated', paymentId]);

    // eSewa payment parameters
    const esewaConfig = {
      amt: amount,
      psc: 0,           // Service charge
      pdc: 0,           // Delivery charge
      txAmt: 0,         // Tax amount
      tAmt: amount,     // Total amount
      pid: orderId,     // Product ID / Order ID
      scd: process.env.ESEWA_MERCHANT_CODE,
      su: `${process.env.FRONTEND_URL}/payment/esewa/success?payment_id=${paymentId}`,
      fu: `${process.env.FRONTEND_URL}/payment/esewa/failure?payment_id=${paymentId}`,
    };

    res.json({
      success: true,
      payment_id: paymentId,
      order_id: orderId,
      esewa_url: `${process.env.ESEWA_BASE_URL}/epay/main`,
      params: esewaConfig,
    });
  } catch (err) {
    console.error('eSewa initiate error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to initiate eSewa payment.' });
  }
};

// @POST /api/payments/esewa/verify
const esewaVerify = async (req, res) => {
  const { oid, amt, refId } = req.body; // oid = order_id, refId = eSewa reference ID

  if (!oid || !amt || !refId) {
    return res.status(400).json({ success: false, message: 'Missing payment verification parameters.' });
  }

  try {
    // Verify with eSewa
    const verifyUrl = `${process.env.ESEWA_BASE_URL}/epay/transrec`;
    const response = await axios.get(verifyUrl, {
      params: {
        amt,
        scd: process.env.ESEWA_MERCHANT_CODE,
        rid: refId,
        pid: oid,
      },
    });

    const isSuccess = response.data.includes('<response_code>Success</response_code>');

    // Update payment in DB
    await pool.execute(
      `UPDATE payments SET status = ?, payment_details = ?, paid_at = ?
       WHERE transaction_id = ?`,
      [
        isSuccess ? 'completed' : 'failed',
        JSON.stringify({ oid, amt, refId, esewa_response: response.data }),
        isSuccess ? new Date() : null,
        oid,
      ]
    );

    if (!isSuccess) {
      return res.status(400).json({ success: false, message: 'eSewa payment verification failed.' });
    }

    res.json({
      success: true,
      message: 'eSewa payment verified successfully.',
      reference_id: refId,
      amount: amt,
    });
  } catch (err) {
    console.error('eSewa verify error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to verify eSewa payment.' });
  }
};

// @GET /api/payments/history - Get user payment history
const getPaymentHistory = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.*, s.title as service_title
       FROM payments p
       LEFT JOIN services s ON p.service_id = s.id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/payments/admin/all - Admin: Get all payments
const getAllPayments = async (req, res) => {
  const { status, method, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT p.*, u.full_name as user_name, u.email as user_email, s.title as service_title
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN services s ON p.service_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND p.status = ?'; params.push(status); }
    if (method) { query += ' AND p.payment_method = ?'; params.push(method); }

    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);

    // Total revenue
    const [revenue] = await pool.execute(
      "SELECT SUM(amount) as total FROM payments WHERE status = 'completed'"
    );

    res.json({ success: true, data: rows, total_revenue: revenue[0].total });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  khaltiInitiate, khaltiVerify,
  esewaInitiate, esewaVerify,
  getPaymentHistory, getAllPayments
};
