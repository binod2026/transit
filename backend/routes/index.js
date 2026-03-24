const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { protect, adminOnly } = require('../middleware/auth');

// Controllers
const { register, login, verifyEmail, forgotPassword, resetPassword, getMe, updateProfile } = require('../controllers/authController');
const { getJobs, getJobBySlug, createJob, updateJob, deleteJob, applyForJob, getMyApplications, getCategories, getAllApplications, updateApplicationStatus } = require('../controllers/jobController');
const { khaltiInitiate, khaltiVerify, esewaInitiate, esewaVerify, getPaymentHistory, getAllPayments } = require('../controllers/paymentController');
const { submitContact, getAllContacts, updateContactStatus, getServices, getServiceBySlug, createService, getTestimonials, getAdminStats } = require('../controllers/generalController');

// Multer - File Upload Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname.replace(/\s/g, '_')}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only PDF, DOC, DOCX, JPG, PNG files are allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
});

// ============================================
// AUTH ROUTES
// ============================================
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/verify-email/:token', verifyEmail);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.get('/auth/me', protect, getMe);
router.put('/auth/update-profile', protect, updateProfile);

// ============================================
// JOB ROUTES
// ============================================
router.get('/jobs/categories', getCategories);
router.get('/jobs', getJobs);
router.get('/jobs/:slug', getJobBySlug);
router.post('/jobs/:id/apply', upload.single('cv_file'), applyForJob);
router.get('/jobs/applications/my', protect, getMyApplications);

// Admin Job Routes
router.post('/admin/jobs', protect, adminOnly, createJob);
router.put('/admin/jobs/:id', protect, adminOnly, updateJob);
router.delete('/admin/jobs/:id', protect, adminOnly, deleteJob);
router.get('/admin/applications', protect, adminOnly, getAllApplications);
router.put('/admin/applications/:id/status', protect, adminOnly, updateApplicationStatus);

// ============================================
// PAYMENT ROUTES
// ============================================
router.post('/payments/khalti/initiate', protect, khaltiInitiate);
router.post('/payments/khalti/verify', protect, khaltiVerify);
router.post('/payments/esewa/initiate', protect, esewaInitiate);
router.post('/payments/esewa/verify', protect, esewaVerify);
router.get('/payments/history', protect, getPaymentHistory);
router.get('/admin/payments', protect, adminOnly, getAllPayments);

// ============================================
// SERVICES & GENERAL ROUTES
// ============================================
router.get('/services', getServices);
router.get('/services/:slug', getServiceBySlug);
router.post('/admin/services', protect, adminOnly, createService);
router.post('/contact', submitContact);
router.get('/admin/contacts', protect, adminOnly, getAllContacts);
router.put('/admin/contacts/:id', protect, adminOnly, updateContactStatus);
router.get('/testimonials', getTestimonials);
router.get('/admin/stats', protect, adminOnly, getAdminStats);

module.exports = router;
