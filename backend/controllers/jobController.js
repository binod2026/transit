const { pool } = require('../config/db');

// @GET /api/jobs - Get all active jobs with filters
const getJobs = async (req, res) => {
  const { category, location, type, search, featured, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT j.*, c.name as category_name, c.slug as category_slug
      FROM jobs j
      LEFT JOIN job_categories c ON j.category_id = c.id
      WHERE j.is_active = TRUE
    `;
    const params = [];

    if (category) { query += ' AND c.slug = ?'; params.push(category); }
    if (location) { query += ' AND j.location LIKE ?'; params.push(`%${location}%`); }
    if (type) { query += ' AND j.job_type = ?'; params.push(type); }
    if (featured) { query += ' AND j.is_featured = TRUE'; }
    if (search) {
      query += ' AND (j.title LIKE ? OR j.description LIKE ? OR j.location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Count total
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as t`;
    const [countResult] = await pool.execute(countQuery, params);
    const total = countResult[0].total;

    query += ' ORDER BY j.is_featured DESC, j.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [jobs] = await pool.execute(query, params);

    res.json({
      success: true,
      data: jobs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch jobs.' });
  }
};

// @GET /api/jobs/:slug - Get single job
const getJobBySlug = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT j.*, c.name as category_name FROM jobs j
       LEFT JOIN job_categories c ON j.category_id = c.id
       WHERE j.slug = ? AND j.is_active = TRUE`,
      [req.params.slug]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    // Increment views
    await pool.execute('UPDATE jobs SET views = views + 1 WHERE id = ?', [rows[0].id]);

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @POST /api/jobs - Admin: Create job
const createJob = async (req, res) => {
  const { title, category_id, location, country, job_type, salary_min, salary_max,
    salary_currency, description, requirements, benefits, vacancies, deadline, is_featured } = req.body;

  try {
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();

    const [result] = await pool.execute(
      `INSERT INTO jobs (title, slug, category_id, location, country, job_type, salary_min, salary_max,
       salary_currency, description, requirements, benefits, vacancies, deadline, is_featured, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, slug, category_id || null, location, country || 'Nepal', job_type || 'full-time',
       salary_min || null, salary_max || null, salary_currency || 'NPR', description,
       requirements || null, benefits || null, vacancies || 1, deadline || null,
       is_featured || false, req.user.id]
    );

    res.status(201).json({ success: true, message: 'Job created successfully.', id: result.insertId, slug });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create job.' });
  }
};

// @PUT /api/jobs/:id - Admin: Update job
const updateJob = async (req, res) => {
  const { title, category_id, location, country, job_type, salary_min, salary_max,
    description, requirements, benefits, vacancies, deadline, is_featured, is_active } = req.body;

  try {
    await pool.execute(
      `UPDATE jobs SET title=?, category_id=?, location=?, country=?, job_type=?, salary_min=?,
       salary_max=?, description=?, requirements=?, benefits=?, vacancies=?, deadline=?,
       is_featured=?, is_active=? WHERE id=?`,
      [title, category_id, location, country, job_type, salary_min, salary_max,
       description, requirements, benefits, vacancies, deadline, is_featured, is_active, req.params.id]
    );
    res.json({ success: true, message: 'Job updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update job.' });
  }
};

// @DELETE /api/jobs/:id - Admin: Delete job
const deleteJob = async (req, res) => {
  try {
    await pool.execute('DELETE FROM jobs WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Job deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete job.' });
  }
};

// @POST /api/jobs/:id/apply - Apply for a job
const applyForJob = async (req, res) => {
  const { applicant_name, applicant_email, applicant_phone, cover_letter } = req.body;
  const job_id = req.params.id;

  try {
    // Check if already applied
    if (req.user) {
      const [existing] = await pool.execute(
        'SELECT id FROM job_applications WHERE job_id = ? AND user_id = ?',
        [job_id, req.user.id]
      );
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: 'You have already applied for this job.' });
      }
    }

    const cv_file = req.file ? req.file.filename : null;

    const [result] = await pool.execute(
      `INSERT INTO job_applications (job_id, user_id, applicant_name, applicant_email,
       applicant_phone, cover_letter, cv_file)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [job_id, req.user ? req.user.id : null, applicant_name, applicant_email,
       applicant_phone, cover_letter, cv_file]
    );

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully! We will contact you soon.',
      id: result.insertId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to submit application.' });
  }
};

// @GET /api/jobs/applications/my - Get user's applications
const getMyApplications = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT ja.*, j.title as job_title, j.location, j.slug as job_slug
       FROM job_applications ja
       JOIN jobs j ON ja.job_id = j.id
       WHERE ja.user_id = ?
       ORDER BY ja.applied_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/jobs/categories - Get all categories
const getCategories = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT c.*, COUNT(j.id) as job_count
       FROM job_categories c
       LEFT JOIN jobs j ON c.id = j.category_id AND j.is_active = TRUE
       GROUP BY c.id ORDER BY c.name`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @GET /api/jobs/admin/applications - Admin: Get all applications
const getAllApplications = async (req, res) => {
  const { status, job_id, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT ja.*, j.title as job_title, j.location
      FROM job_applications ja JOIN jobs j ON ja.job_id = j.id WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND ja.status = ?'; params.push(status); }
    if (job_id) { query += ' AND ja.job_id = ?'; params.push(job_id); }

    query += ' ORDER BY ja.applied_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @PUT /api/jobs/applications/:id/status - Admin: Update application status
const updateApplicationStatus = async (req, res) => {
  const { status, notes } = req.body;
  try {
    await pool.execute(
      'UPDATE job_applications SET status = ?, notes = ? WHERE id = ?',
      [status, notes, req.params.id]
    );
    res.json({ success: true, message: 'Application status updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  getJobs, getJobBySlug, createJob, updateJob, deleteJob,
  applyForJob, getMyApplications, getCategories, getAllApplications, updateApplicationStatus
};
