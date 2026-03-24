# 🚀 Recruitly Group — Full Stack Website

A complete recruitment agency website built with **Node.js + Express + MySQL**, with **Khalti & eSewa** payment integration, **JWT authentication**, and a full admin dashboard.

---

## 📁 Project Structure

```
recruitly-group/
├── backend/
│   ├── config/
│   │   ├── db.js              # MySQL connection pool
│   │   ├── email.js           # Nodemailer email helper
│   │   └── schema.sql         # Database schema + seed data
│   ├── controllers/
│   │   ├── authController.js  # Register, Login, Password Reset
│   │   ├── jobController.js   # Jobs CRUD + Applications
│   │   ├── paymentController.js # Khalti + eSewa integration
│   │   └── generalController.js # Services, Contact, Testimonials
│   ├── middleware/
│   │   └── auth.js            # JWT protect + role guards
│   ├── routes/
│   │   └── index.js           # All API routes
│   ├── uploads/               # Uploaded CV files (auto-created)
│   ├── server.js              # Express app entry point
│   ├── package.json
│   └── .env.example           # Environment variable template
│
└── frontend/
    ├── index.html             # Main landing page
    ├── login.html             # Login page
    ├── register.html          # Registration page
    ├── dashboard.html         # Candidate dashboard
    ├── jobs.html              # Browse all jobs
    ├── job-detail.html        # Job detail + apply form
    ├── admin/
    │   └── dashboard.html     # Admin dashboard
    ├── css/
    │   └── style.css          # Main stylesheet
    └── js/
        └── main.js            # Frontend JavaScript
```

---

## ⚡ Quick Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=recruitly_group
JWT_SECRET=your_jwt_secret_here

# Gmail SMTP
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_gmail_app_password

# Khalti
KHALTI_SECRET_KEY=your_khalti_secret_key

# eSewa
ESEWA_MERCHANT_CODE=your_esewa_merchant_code

FRONTEND_URL=http://localhost:5000
```

### 3. Setup MySQL Database

```bash
mysql -u root -p < backend/config/schema.sql
```

Or run manually in MySQL Workbench / phpMyAdmin:
- Open `backend/config/schema.sql`
- Execute the entire file

### 4. Start the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Open: **http://localhost:5000**

---

## 🔑 Default Admin Login

| Field    | Value                        |
|----------|------------------------------|
| Email    | admin@recruitlygroup.com     |
| Password | Admin@123                    |

> ⚠️ **Change the admin password immediately after first login!**

---

## 📡 API Endpoints

### Auth
| Method | Endpoint                    | Access  |
|--------|-----------------------------|---------|
| POST   | /api/auth/register          | Public  |
| POST   | /api/auth/login             | Public  |
| GET    | /api/auth/verify-email/:token | Public |
| POST   | /api/auth/forgot-password   | Public  |
| POST   | /api/auth/reset-password    | Public  |
| GET    | /api/auth/me                | Private |
| PUT    | /api/auth/update-profile    | Private |

### Jobs
| Method | Endpoint                              | Access  |
|--------|---------------------------------------|---------|
| GET    | /api/jobs                             | Public  |
| GET    | /api/jobs/:slug                       | Public  |
| GET    | /api/jobs/categories                  | Public  |
| POST   | /api/jobs/:id/apply                   | Public  |
| GET    | /api/jobs/applications/my             | Private |
| POST   | /api/admin/jobs                       | Admin   |
| PUT    | /api/admin/jobs/:id                   | Admin   |
| DELETE | /api/admin/jobs/:id                   | Admin   |
| GET    | /api/admin/applications               | Admin   |
| PUT    | /api/admin/applications/:id/status    | Admin   |

### Payments
| Method | Endpoint                         | Access  |
|--------|----------------------------------|---------|
| POST   | /api/payments/khalti/initiate    | Private |
| POST   | /api/payments/khalti/verify      | Private |
| POST   | /api/payments/esewa/initiate     | Private |
| POST   | /api/payments/esewa/verify       | Private |
| GET    | /api/payments/history            | Private |
| GET    | /api/admin/payments              | Admin   |

### General
| Method | Endpoint                     | Access  |
|--------|------------------------------|---------|
| GET    | /api/services                | Public  |
| GET    | /api/testimonials            | Public  |
| POST   | /api/contact                 | Public  |
| GET    | /api/admin/contacts          | Admin   |
| GET    | /api/admin/stats             | Admin   |

---

## 💳 Payment Integration

### Khalti
1. Sign up at [khalti.com](https://khalti.com)
2. Get your **Secret Key** from the merchant dashboard
3. Add to `.env`: `KHALTI_SECRET_KEY=your_key`
4. For testing, use Khalti sandbox credentials

### eSewa
1. Sign up at [esewa.com.np](https://esewa.com.np)
2. Get your **Merchant Code** and **Secret Key**
3. Add to `.env`: `ESEWA_MERCHANT_CODE=your_code`
4. For testing: `ESEWA_BASE_URL=https://uat.esewa.com.np`
5. For production: `ESEWA_BASE_URL=https://esewa.com.np`

---

## 🌐 Deployment (Production)

### Using PM2

```bash
npm install -g pm2
cd backend
pm2 start server.js --name "recruitly-group"
pm2 save
pm2 startup
```

### Environment
- Change `NODE_ENV=production` in `.env`
- Update `FRONTEND_URL` to your live domain
- Update eSewa URL to production endpoint
- Use a strong `JWT_SECRET`

### Nginx Config (example)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🔒 Security Features

- ✅ JWT Authentication with token expiry
- ✅ Bcrypt password hashing (10 salt rounds)
- ✅ Rate limiting (100 req/15min general, 10 req/15min auth)
- ✅ Helmet.js security headers
- ✅ CORS protection
- ✅ File upload validation (type + size)
- ✅ SQL injection protection (parameterized queries)
- ✅ Admin role-based access control

---

## 📧 Email Setup (Gmail)

1. Go to Google Account → Security → App Passwords
2. Generate an App Password for "Mail"
3. Use this password (not your Gmail password) in `.env`

---

## 🛠 Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Runtime  | Node.js                 |
| Framework| Express.js              |
| Database | MySQL 8+                |
| Auth     | JWT + Bcrypt            |
| Email    | Nodemailer (Gmail SMTP) |
| Payment  | Khalti API + eSewa API  |
| Security | Helmet + Rate Limiter   |
| Frontend | Vanilla HTML/CSS/JS     |

---

## 📞 Support

For issues or customization, refer to:
- [Khalti Docs](https://docs.khalti.com)
- [eSewa Docs](https://developer.esewa.com.np)
- [MySQL Docs](https://dev.mysql.com/doc/)
