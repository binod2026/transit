const { pool } = require('../config/db');
const { sendEmail } = require('../config/email');

// @POST /api/contact
const submitContact = async (req, res) => {
  const { name, email, phone, subject, message, type } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO contacts (name, email, phone, subject, message, type) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, phone || null, subject || 'General Inquiry', message, type || 'general']
    );

    // Send confirmation email to user
    try {
      await sendEmail({
        to: email,
        subject: 'We received your message - Recruitly Group',
        html: `
          <h2>Thank you for contacting us, ${name}!</h2>
          <p>We have received your message and will get back to you within 24-48 hours.</p>
          <hr/>
          <p><strong>Your Message:</strong></p>
          <p>${message}</p>
          <br/>
          <p>Best regards,<br/>Recruitly Group Team</p>
        `,
      });

      // Notify admin
      await sendEmail({
        to: process.env.EMAIL_USER,
        subject: `New Contact Inquiry: ${subject || 'General'}`,
        html: `
          <h3>New Contact Form Submission</h3>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Phone:</strong> ${phone || 'N/A'}</p>
          <p><strong>Type:</strong> ${type || 'general'}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong><br/>${message}</p>
        `,
      });
    } catch (emailErr) {
      console.error('Email error:', emailErr.message);
    }

    res.status(201).json({ success: true, message: 'Message sent successfully! We will contact you shortly.', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
};

// @GET /api/contact/admin - Admin: Get all contacts
const getAllContacts = async (req, res) => {
  const { status, type } = req.query;
  try {
    let query = 'SELECT * FROM contacts WHERE 1=1';
    const params = [];
    if (status) { query += ' AND status = ?'; params.push(status); }
    if (type) { query += ' AND type = ?'; params.push(type); }
    query += ' ORDER BY created_at DESC';
    const [rows] = await pool.execute(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @PUT /api/contact/admin/:id
const updateContactStatus = async (req, res) => {
  const { status } = req.body;
  try {
    await pool.execute('UPDATE contacts SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Contact status updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/services - Get all active services
const getServices = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM services WHERE is_active = TRUE ORDER BY sort_order ASC'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/services/:slug
const getServiceBySlug = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM services WHERE slug = ?', [req.params.slug]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Service not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @POST /api/services - Admin: Create service
const createService = async (req, res) => {
  const { title, description, icon, price, sort_order } = req.body;
  try {
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    await pool.execute(
      'INSERT INTO services (title, slug, description, icon, price, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [title, slug, description, icon, price || null, sort_order || 0]
    );
    res.status(201).json({ success: true, message: 'Service created.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/testimonials
const getTestimonials = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM testimonials WHERE is_active = TRUE ORDER BY created_at DESC'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/admin/stats - Dashboard stats
const getAdminStats = async (req, res) => {
  try {
    const [[jobs]] = await pool.execute('SELECT COUNT(*) as count FROM jobs WHERE is_active = TRUE');
    const [[users]] = await pool.execute("SELECT COUNT(*) as count FROM users WHERE role = 'candidate'");
    const [[applications]] = await pool.execute('SELECT COUNT(*) as count FROM job_applications');
    const [[contacts]] = await pool.execute("SELECT COUNT(*) as count FROM contacts WHERE status = 'new'");
    const [[revenue]] = await pool.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed'");
    const [[pending_apps]] = await pool.execute("SELECT COUNT(*) as count FROM job_applications WHERE status = 'pending'");

    res.json({
      success: true,
      stats: {
        active_jobs: jobs.count,
        total_candidates: users.count,
        total_applications: applications.count,
        new_contacts: contacts.count,
        total_revenue: revenue.total,
        pending_applications: pending_apps.count,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  submitContact, getAllContacts, updateContactStatus,
  getServices, getServiceBySlug, createService,
  getTestimonials, getAdminStats
};
