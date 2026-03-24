// ============================================
// RECRUITLY GROUP - FRONTEND JS
// ============================================

const API = '/api';

// ============================================
// NAVBAR
// ============================================
const navbar = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  if (window.scrollY > 20) {
    navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.08)';
  } else {
    navbar.style.boxShadow = '';
  }

  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    backToTop.classList.toggle('visible', window.scrollY > 400);
  }
});

if (hamburger) {
  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// Close menu on link click
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ============================================
// BACK TO TOP
// ============================================
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ============================================
// TOAST NOTIFICATION
// ============================================
function showToast(message, type = 'default') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => { toast.className = 'toast'; }, 3500);
}

// ============================================
// COUNTER ANIMATION
// ============================================
function animateCounters() {
  document.querySelectorAll('.stat-num').forEach(el => {
    const target = parseInt(el.getAttribute('data-count'));
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current).toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 16);
  });
}

// Trigger counters when hero is visible
const heroObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { animateCounters(); heroObserver.disconnect(); } });
}, { threshold: 0.3 });

const heroEl = document.querySelector('.hero');
if (heroEl) heroObserver.observe(heroEl);

// ============================================
// LOAD SERVICES
// ============================================
async function loadServices() {
  const grid = document.getElementById('servicesGrid');
  if (!grid) return;

  try {
    const res = await fetch(`${API}/services`);
    const data = await res.json();

    if (data.success && data.data.length) {
      grid.innerHTML = data.data.map(s => `
        <div class="service-card">
          <div class="service-icon"><i class="${s.icon || 'fas fa-briefcase'}"></i></div>
          <h3>${s.title}</h3>
          <p>${s.description || ''}</p>
          ${s.price ? `<div class="service-price">Starting from <span>NPR ${Number(s.price).toLocaleString()}</span></div>` : '<div class="service-price">Contact for pricing</div>'}
        </div>
      `).join('');
    } else {
      // Fallback static content
      grid.innerHTML = getDefaultServices();
    }
  } catch {
    grid.innerHTML = getDefaultServices();
  }
}

function getDefaultServices() {
  const services = [
    { icon: 'fas fa-globe', title: 'Overseas Job Placement', desc: 'We connect skilled Nepali workers with top employers across the Middle East, Europe, and Asia.', price: 5000 },
    { icon: 'fas fa-file-alt', title: 'CV Writing & Career Counseling', desc: 'Professional CV writing and career guidance to help you land your dream job abroad.', price: 1500 },
    { icon: 'fas fa-folder-open', title: 'Documentation Assistance', desc: 'Complete support for passport, visa, and all required documentation for foreign employment.', price: 2000 },
    { icon: 'fas fa-graduation-cap', title: 'Pre-Departure Training', desc: 'Comprehensive training programs to prepare candidates for working and living abroad.', price: 3000 },
    { icon: 'fas fa-building', title: 'Employer Staffing Solutions', desc: 'End-to-end manpower recruitment for companies looking to hire skilled Nepali talent.', price: null },
    { icon: 'fas fa-medkit', title: 'Medical & Insurance Assistance', desc: 'Medical testing facilitation and insurance support for overseas workers.', price: 1000 },
  ];
  return services.map(s => `
    <div class="service-card">
      <div class="service-icon"><i class="${s.icon}"></i></div>
      <h3>${s.title}</h3>
      <p>${s.desc}</p>
      ${s.price ? `<div class="service-price">Starting from <span>NPR ${s.price.toLocaleString()}</span></div>` : '<div class="service-price">Contact for pricing</div>'}
    </div>
  `).join('');
}

// ============================================
// LOAD JOBS
// ============================================
async function loadJobs(params = {}) {
  const grid = document.getElementById('jobsGrid');
  if (!grid) return;

  grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading jobs...</div>';

  try {
    const query = new URLSearchParams({ ...params, limit: 6, featured: true });
    const res = await fetch(`${API}/jobs?${query}`);
    const data = await res.json();

    if (data.success && data.data.length) {
      grid.innerHTML = data.data.map(job => renderJobCard(job)).join('');
    } else {
      grid.innerHTML = getDefaultJobs();
    }
  } catch {
    grid.innerHTML = getDefaultJobs();
  }
}

function renderJobCard(job) {
  const deadline = job.deadline ? new Date(job.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Open';
  const salary = job.salary_min
    ? `${job.salary_currency || 'NPR'} ${Number(job.salary_min).toLocaleString()}${job.salary_max ? ' – ' + Number(job.salary_max).toLocaleString() : '+'}`
    : 'Negotiable';

  return `
    <div class="job-card">
      <div class="job-header">
        <div class="job-cat-icon"><i class="${getCategoryIcon(job.category_name)}"></i></div>
        <div class="job-badges">
          ${job.is_featured ? '<span class="badge badge-featured">Featured</span>' : ''}
          <span class="badge badge-type">${job.job_type || 'Full Time'}</span>
        </div>
      </div>
      <h3>${job.title}</h3>
      <div class="job-meta">
        <span><i class="fas fa-map-marker-alt"></i> ${job.location || job.country || 'Abroad'}</span>
        ${job.category_name ? `<span><i class="fas fa-tag"></i> ${job.category_name}</span>` : ''}
        <span><i class="fas fa-users"></i> ${job.vacancies || 1} Opening${job.vacancies > 1 ? 's' : ''}</span>
      </div>
      <div class="job-salary"><i class="fas fa-money-bill-wave"></i> ${salary}</div>
      <div class="job-footer">
        <span class="job-deadline"><i class="fas fa-calendar"></i> Deadline: ${deadline}</span>
        <a href="job-detail.html?slug=${job.slug}" class="btn btn-primary" style="padding:8px 20px;font-size:0.85rem;">Apply Now</a>
      </div>
    </div>
  `;
}

function getCategoryIcon(category) {
  const icons = {
    'Engineering': 'fas fa-cogs',
    'Healthcare': 'fas fa-heartbeat',
    'Hospitality': 'fas fa-concierge-bell',
    'Construction': 'fas fa-hard-hat',
    'IT & Technology': 'fas fa-laptop-code',
    'Finance': 'fas fa-chart-line',
    'Sales & Marketing': 'fas fa-bullhorn',
    'Security': 'fas fa-shield-alt',
  };
  return icons[category] || 'fas fa-briefcase';
}

function getDefaultJobs() {
  const jobs = [
    { title: 'Civil Engineer', location: 'Qatar', type: 'Full Time', salary: 'QAR 3,500 – 5,000', deadline: 'Jan 15, 2025', featured: true, cat: 'fas fa-hard-hat' },
    { title: 'Staff Nurse (ICU)', location: 'Saudi Arabia', type: 'Full Time', salary: 'SAR 5,000+', deadline: 'Jan 20, 2025', featured: true, cat: 'fas fa-heartbeat' },
    { title: 'Hotel Chef', location: 'Dubai, UAE', type: 'Full Time', salary: 'AED 3,000 – 4,500', deadline: 'Feb 1, 2025', featured: false, cat: 'fas fa-concierge-bell' },
    { title: 'IT Support Specialist', location: 'Malaysia', type: 'Full Time', salary: 'MYR 4,000+', deadline: 'Feb 10, 2025', featured: false, cat: 'fas fa-laptop-code' },
    { title: 'Security Guard', location: 'Kuwait', type: 'Full Time', salary: 'KWD 180 – 220', deadline: 'Jan 28, 2025', featured: true, cat: 'fas fa-shield-alt' },
    { title: 'Electrician', location: 'Oman', type: 'Contract', salary: 'OMR 250 – 350', deadline: 'Feb 5, 2025', featured: false, cat: 'fas fa-bolt' },
  ];
  return jobs.map(j => `
    <div class="job-card">
      <div class="job-header">
        <div class="job-cat-icon"><i class="${j.cat}"></i></div>
        <div class="job-badges">
          ${j.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
          <span class="badge badge-type">${j.type}</span>
        </div>
      </div>
      <h3>${j.title}</h3>
      <div class="job-meta">
        <span><i class="fas fa-map-marker-alt"></i> ${j.location}</span>
        <span><i class="fas fa-users"></i> 5 Openings</span>
      </div>
      <div class="job-salary"><i class="fas fa-money-bill-wave"></i> ${j.salary}</div>
      <div class="job-footer">
        <span class="job-deadline"><i class="fas fa-calendar"></i> Deadline: ${j.deadline}</span>
        <a href="login.html" class="btn btn-primary" style="padding:8px 20px;font-size:0.85rem;">Apply Now</a>
      </div>
    </div>
  `).join('');
}

// ============================================
// LOAD CATEGORIES IN FILTER
// ============================================
async function loadCategories() {
  const select = document.getElementById('categoryFilter');
  if (!select) return;

  try {
    const res = await fetch(`${API}/jobs/categories`);
    const data = await res.json();
    if (data.success) {
      data.data.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat.slug;
        opt.textContent = `${cat.name} (${cat.job_count})`;
        select.appendChild(opt);
      });
    }
  } catch (e) { /* use defaults */ }
}

// Job search & filter
const jobSearch = document.getElementById('jobSearch');
const categoryFilter = document.getElementById('categoryFilter');
const typeFilter = document.getElementById('typeFilter');

let searchTimeout;
function handleJobFilter() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    const params = {};
    if (jobSearch?.value) params.search = jobSearch.value;
    if (categoryFilter?.value) params.category = categoryFilter.value;
    if (typeFilter?.value) params.type = typeFilter.value;
    loadJobs(params);
  }, 400);
}

if (jobSearch) jobSearch.addEventListener('input', handleJobFilter);
if (categoryFilter) categoryFilter.addEventListener('change', handleJobFilter);
if (typeFilter) typeFilter.addEventListener('change', handleJobFilter);

// ============================================
// LOAD TESTIMONIALS
// ============================================
async function loadTestimonials() {
  const grid = document.getElementById('testimonialsGrid');
  if (!grid) return;

  try {
    const res = await fetch(`${API}/testimonials`);
    const data = await res.json();

    if (data.success && data.data.length) {
      grid.innerHTML = data.data.map(t => renderTestimonial(t)).join('');
    } else {
      grid.innerHTML = getDefaultTestimonials();
    }
  } catch {
    grid.innerHTML = getDefaultTestimonials();
  }
}

function renderTestimonial(t) {
  const stars = '★'.repeat(t.rating || 5) + '☆'.repeat(5 - (t.rating || 5));
  const initial = t.name.charAt(0).toUpperCase();
  return `
    <div class="testimonial-card">
      <div class="testimonial-stars">${stars}</div>
      <p>"${t.message}"</p>
      <div class="testimonial-author">
        <div class="testimonial-avatar">${initial}</div>
        <div>
          <span class="testimonial-name">${t.name}</span>
          <span class="testimonial-pos">${t.position || ''} ${t.company ? '— ' + t.company : ''}</span>
        </div>
      </div>
    </div>
  `;
}

function getDefaultTestimonials() {
  const testimonials = [
    { name: 'Ram Sharma', position: 'Civil Engineer', company: 'Qatar Petroleum', message: 'Recruitly Group helped me find an excellent engineering job in Qatar. Their process was transparent and professional from start to finish.', rating: 5 },
    { name: 'Sunita Tamang', position: 'Staff Nurse', company: 'Royal Hospital, UAE', message: 'I am grateful to Recruitly Group for helping me secure a nursing position in the UAE. They handled all my documentation perfectly.', rating: 5 },
    { name: 'Bikash Thapa', position: 'Hotel Manager', company: 'Marriott Hotels', message: 'Professional service and excellent support throughout the entire recruitment process. Highly recommended for anyone seeking overseas employment!', rating: 4 },
    { name: 'Puja Rai', position: 'IT Developer', company: 'Tech Solutions, Malaysia', message: 'Found an amazing IT job through Recruitly Group. Their team was supportive every step of the way. Best recruitment agency in Nepal!', rating: 5 },
  ];
  return testimonials.map(t => renderTestimonial(t)).join('');
}

// ============================================
// CONTACT FORM
// ============================================
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('contactSubmitBtn');
    const alertEl = document.getElementById('contactAlert');
    const formData = Object.fromEntries(new FormData(contactForm).entries());

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    try {
      const res = await fetch(`${API}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      alertEl.style.display = 'block';
      if (data.success) {
        alertEl.className = 'alert alert-success';
        alertEl.textContent = data.message;
        contactForm.reset();
        showToast('Message sent successfully!', 'success');
      } else {
        alertEl.className = 'alert alert-error';
        alertEl.textContent = data.message || 'Failed to send message.';
      }
    } catch {
      alertEl.style.display = 'block';
      alertEl.className = 'alert alert-error';
      alertEl.textContent = 'Network error. Please try again.';
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Send Message <i class="fas fa-paper-plane"></i>';
    }
  });
}

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  loadServices();
  loadJobs();
  loadCategories();
  loadTestimonials();
});
