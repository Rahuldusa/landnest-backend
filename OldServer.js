// const express = require('express');
// const mysql = require('mysql2/promise');
// const cors = require('cors');
// const helmet = require('helmet');
// const rateLimit = require('express-rate-limit');
// require('dotenv').config();

// const app = express();
// const PORT = process.env.PORT || 5000;

// // Security Middleware
// app.use(helmet());
// app.use(cors({
//   origin: ['http://localhost:3000', 'http://localhost:5173' ,'http://localhost:8080'], // React/Vite dev servers
//   credentials: true
// }));

// // Rate limiting
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100 // limit each IP to 100 requests per windowMs
// });
// app.use(limiter);

// // Body parsing middleware
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true }));

// // MySQL connection pool
// const pool = mysql.createPool({
//   host: process.env.DB_HOST || 'localhost',
//   user: process.env.DB_USER || 'root',
//   password: process.env.DB_PASSWORD || '',
//   database: process.env.DB_NAME || 'landnest_db',
//   port: process.env.DB_PORT || 3306,
//   waitForConnections: true,
//   connectionLimit: 10,
//   queueLimit: 0
// });

// // Test database connection
// async function testConnection() {
//   try {
//     const connection = await pool.getConnection();
//     console.log('✅ Connected to MySQL database');
//     connection.release();
//   } catch (error) {
//     console.error('❌ Database connection failed:', error.message);
//   }
// }

// // Create contacts table if not exists
// async function createTable() {
//   try {
//     const createTableQuery = `
//       CREATE TABLE IF NOT EXISTS contacts (
//         id INT AUTO_INCREMENT PRIMARY KEY,
//         name VARCHAR(255) NOT NULL,
//         email VARCHAR(255) NOT NULL,
//         subject VARCHAR(500) NOT NULL,
//         message TEXT NOT NULL,
//         status ENUM('new', 'read', 'replied') DEFAULT 'new',
//         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
//         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
//         INDEX idx_email (email),
//         INDEX idx_status (status),
//         INDEX idx_created_at (created_at)
//       )
//     `;
    
//     await pool.execute(createTableQuery);
//     console.log('✅ Contacts table ready');
//   } catch (error) {
//     console.error('❌ Error creating table:', error.message);
//   }
// }

// // Validation function
// function validateContactData(data) {
//   const errors = [];
  
//   if (!data.name || data.name.trim().length < 2) {
//     errors.push('Name must be at least 2 characters long');
//   }
  
//   if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
//     errors.push('Valid email is required');
//   }
  
//   if (!data.subject || data.subject.trim().length < 5) {
//     errors.push('Subject must be at least 5 characters long');
//   }
  
//   if (!data.message || data.message.trim().length < 10) {
//     errors.push('Message must be at least 10 characters long');
//   }
  
//   return errors;
// }

// // Contact form submission endpoint
// app.post('/api/contact', async (req, res) => {
//   try {
//     const { name, email, subject, message } = req.body;

//     // Validate required fields
//     if (!name || !email || !subject || !message) {
//       return res.status(400).json({
//         success: false,
//         message: 'All fields are required'
//       });
//     }

//     // Validate data
//     const validationErrors = validateContactData(req.body);
//     if (validationErrors.length > 0) {
//       return res.status(400).json({
//         success: false,
//         message: validationErrors.join(', ')
//       });
//     }

//     // Sanitize data
//     const sanitizedData = {
//       name: name.trim(),
//       email: email.trim().toLowerCase(),
//       subject: subject.trim(),
//       message: message.trim()
//     };

//     // Insert into database
//     const [result] = await pool.execute(
//       'INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)',
//       [sanitizedData.name, sanitizedData.email, sanitizedData.subject, sanitizedData.message]
//     );

//     console.log(`✅ New contact form submission from: ${sanitizedData.email}`);

//     res.status(201).json({
//       success: true,
//       message: 'Contact form submitted successfully',
//       data: {
//         id: result.insertId,
//         ...sanitizedData
//       }
//     });

//   } catch (error) {
//     console.error('❌ Error submitting contact form:', error);
    
//     // Handle duplicate submissions or other MySQL errors
//     if (error.code === 'ER_DUP_ENTRY') {
//       return res.status(400).json({
//         success: false,
//         message: 'You have already submitted a form recently'
//       });
//     }

//     res.status(500).json({
//       success: false,
//       message: 'Internal server error. Please try again later.'
//     });
//   }
// });

// // Get all contacts (for admin purposes)
// app.get('/api/contacts', async (req, res) => {
//   try {
//     const [rows] = await pool.execute(`
//       SELECT id, name, email, subject, message, status, created_at 
//       FROM contacts 
//       ORDER BY created_at DESC
//     `);

//     res.json({
//       success: true,
//       data: rows
//     });
//   } catch (error) {
//     console.error('Error fetching contacts:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error fetching contacts'
//     });
//   }
// });

// // Update contact status
// app.patch('/api/contacts/:id/status', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { status } = req.body;

//     if (!['new', 'read', 'replied'].includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid status'
//       });
//     }

//     await pool.execute(
//       'UPDATE contacts SET status = ? WHERE id = ?',
//       [status, id]
//     );

//     res.json({
//       success: true,
//       message: 'Status updated successfully'
//     });
//   } catch (error) {
//     console.error('Error updating status:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error updating status'
//     });
//   }
// });

// // Health check endpoint
// app.get('/api/health', async (req, res) => {
//   try {
//     await pool.execute('SELECT 1');
//     res.json({
//       success: true,
//       message: 'Server and database are running properly',
//       timestamp: new Date().toISOString()
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Database connection failed'
//     });
//   }
// });

// // Add to your existing server.js

// // Get contact by ID
// app.get('/api/contacts/:id', async (req, res) => {
//   try {
//     const [rows] = await pool.execute(
//       'SELECT * FROM contacts WHERE id = ?',
//       [req.params.id]
//     );

//     if (rows.length === 0) {
//       return res.status(404).json({
//         success: false,
//         message: 'Contact not found'
//       });
//     }

//     res.json({
//       success: true,
//       data: rows[0]
//     });
//   } catch (error) {
//     console.error('Error fetching contact:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error fetching contact'
//     });
//   }
// });

// // Delete contact
// app.delete('/api/contacts/:id', async (req, res) => {
//   try {
//     const [result] = await pool.execute(
//       'DELETE FROM contacts WHERE id = ?',
//       [req.params.id]
//     );

//     if (result.affectedRows === 0) {
//       return res.status(404).json({
//         success: false,
//         message: 'Contact not found'
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Contact deleted successfully'
//     });
//   } catch (error) {
//     console.error('Error deleting contact:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error deleting contact'
//     });
//   }
// });

// // Update contact (full update)
// app.put('/api/contacts/:id', async (req, res) => {
//   try {
//     const { name, email, subject, message, status } = req.body;
    
//     // Validate required fields
//     if (!name || !email || !subject || !message || !status) {
//       return res.status(400).json({
//         success: false,
//         message: 'All fields are required'
//       });
//     }

//     const [result] = await pool.execute(
//       'UPDATE contacts SET name = ?, email = ?, subject = ?, message = ?, status = ? WHERE id = ?',
//       [name, email, subject, message, status, req.params.id]
//     );

//     if (result.affectedRows === 0) {
//       return res.status(404).json({
//         success: false,
//         message: 'Contact not found'
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Contact updated successfully'
//     });
//   } catch (error) {
//     console.error('Error updating contact:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error updating contact'
//     });
//   }
// });


// // Initialize database and start server
// async function startServer() {
//   await testConnection();
//   await createTable();
  
//   app.listen(PORT, () => {
//     console.log(`🚀 Server running on port ${PORT}`);
//     console.log(`📧 Contact endpoint: http://localhost:${PORT}/api/contact`);
//     console.log(`❤️ Health check: http://localhost:${PORT}/api/health`);
//   });
// }

// startServer().catch(console.error);