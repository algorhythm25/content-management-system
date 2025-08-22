require('dotenv').config();

const express = require('express');
const path = require('path');
const mysql = require('mysql2/promise'); 
const bcrypt = require('bcryptjs');
const multer = require('multer');
const fsp = require('fs');  
const fs = require('fs/promises'); 
const http = require('http'); 
const { Server } = require('socket.io'); 
const app = express();
const server = http.createServer(app); 
const io = new Server(server); 


const PORT = process.env.PORT || 3000; 

// ----------------- MySQL Database Configuration -----------------

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'algo@2512',
    database: process.env.DB_NAME || 'pucsd',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// connection pool

let pool;

async function connectToDatabase() {
    try {
        pool = await mysql.createPool(dbConfig);
        console.log('Connected to MySQL database successfully!');
    } catch (err) {
        console.error('Failed to connect to MySQL database:', err.message);
        console.error('Please check your database credentials in .env or server.js');
        process.exit(1); 
    }
}

// Call the connection function

connectToDatabase();

// ------------------ Middleware --------------------

// Serving static files from the 'public' directory

app.use(express.static(path.join(__dirname, 'public')));

// Parse JSON bodies for API requests

app.use(express.json());


// ----------------------------------------------- API Routes -------------------------------------------------------

// ------------------ This is a Signup Route ------------------------

app.post('/api/signup', async (req, res) => {

    const { username, email, password: plainTextPassword } = req.body; 

    // Server-side validation

    if (!username || !email || !plainTextPassword) { 

        return res.status(400).json({ message: 'All fields are required.' });
    }
    if (username.length < 3) {

        return res.status(400).json({ message: 'Username must be at least 3 characters long.' });
    }
    if (plainTextPassword.length < 6) { 

        return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }


    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        return res.status(400).json({ message: 'Invalid email format.' });
    }

    try {

        const [existingUsers] = await pool.execute(
            'SELECT id FROM admins WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({ message: 'Username or Email already exists.' });
        }

        const hashedPassword = await bcrypt.hash(plainTextPassword, 10); 

        

        const [result] = await pool.execute(
            'INSERT INTO admins (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword] 
        );

        console.log('New user registered with ID:', result.insertId);
        res.status(201).json({ message: 'Account created successfully!', user: { id: result.insertId, username, email } });

    } catch (error) {
        console.error('Error during signup:', error);


        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Username or email already exists.' });
        }

        res.status(500).json({ message: 'Server error during signup. Please try again later.' });
    }
});

// ------------------------ Login Route ------------------------

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    // Server-side validation

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and Password are required.' });
    }

    try {
        

        const [users] = await pool.execute(
            'SELECT id, username, email, password FROM admins WHERE username = ?',
            [username]
        );

        const user = users[0]; 

        if (!user) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password); 

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        res.status(200).json({ message: 'Login successful!', user: { username: user.username, email: user.email } });

    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ message: 'Server error during login. Please try again later.' });
    }
});

// ------------------------ Log Out Route ------------------------

app.post('/api/logout', (req, res) => {
    
    res.json({ success: true, message: 'Logged out successfully' });
});

// ------------------------ feedback Route ------------------------

app.post('/api/feedback', async (req, res) => {
    const { name, address, country, email, phone1, phone2, fax, feedbackDetails } = req.body;

    // Basic server-side validation 
    
    if (!name || !feedbackDetails) {
        return res.status(400).json({ message: 'Name and Feedback details are required.' });
    }

    try {
        const [result] = await pool.execute(
            'INSERT INTO feedback (fname, faddress, fcountry, femail, fphone1, fphone2, ffax, feedback_details) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, address, country, email, phone1, phone2, fax, feedbackDetails]
        );

        console.log(`Feedback from ${name} inserted with ID: ${result.insertId}`);
        return res.status(200).json({ message: 'Feedback submitted successfully!' });

    } catch (error) {
        console.error('Error submitting feedback to database:', error);
        return res.status(500).json({ message: 'Server error: Failed to submit feedback.' });
    }
});

// ------------------------ Admin Content Management API Routes ------------------------

// Multer configuration for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

// Get all content for Our History page
app.get('/api/history-content', async (req, res) => {
    try {
        const [pages] = await pool.execute(
            'SELECT * FROM pages WHERE page_name = ?',
            ['ourhistory']
        );

        let pageId;
        if (pages.length === 0) {
            const [result] = await pool.execute(
                'INSERT INTO pages (page_name, title, meta_description) VALUES (?, ?, ?)',
                ['ourhistory', 'Our History', 'History of Pune University Computer Science Department']
            );
            pageId = result.insertId;
        } else {
            pageId = pages[0].pid;  
        }

        const [headings] = await pool.execute(
            'SELECT * FROM page_headings WHERE page_id = ? ORDER BY display_order LIMIT 1',
            [pageId]
        );


        const [paragraphs] = await pool.execute(
            'SELECT * FROM page_paragraphs WHERE page_id = ? ORDER BY display_order',
            [pageId]
        );

        const [images] = await pool.execute(
            `SELECT pm.*, ml.* FROM page_media pm 
             JOIN media_library ml ON pm.media_id = ml.mid 
             WHERE pm.page_id = ? ORDER BY pm.display_order`,
            [pageId]
        );

        res.json({
            pageId,
            headings,
            paragraphs,
            images
        });

    } catch (error) {
        console.error('Error fetching history content:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});


// Update heading
app.put('/api/update-heading/:id', async (req, res) => {
    const { id } = req.params;
    const { heading_text, heading_level } = req.body;

    try {
        await pool.execute(
            'UPDATE page_headings SET heading_text = ?, heading_level = ?, updated_at = NOW() WHERE phid = ?',
            [heading_text, heading_level || 'h1', id]
        );

        res.json({ message: 'Heading updated successfully' });
    } catch (error) {
        console.error('Error updating heading:', error);
        res.status(500).json({ message: 'Failed to update heading' });
    }
});

// Update paragraph
app.put('/api/update-paragraph/:id', async (req, res) => {
    const { id } = req.params;
    const { paragraph_text } = req.body;

    try {
        await pool.execute(
            'UPDATE page_paragraphs SET paragraph_text = ?, updated_at = NOW() WHERE ppid = ?',
            [paragraph_text, id]
        );

        res.json({ message: 'Paragraph updated successfully' });
    } catch (error) {
        console.error('Error updating paragraph:', error);
        res.status(500).json({ message: 'Failed to update paragraph' });
    }
});

// Add new paragraph
app.post('/api/add-paragraph', async (req, res) => {
    const { page_id, paragraph_text, section_name } = req.body;

    try {
        
        const [maxOrder] = await pool.execute(
            'SELECT MAX(display_order) as max_order FROM page_paragraphs WHERE page_id = ?',
            [page_id]
        );

        const nextOrder = (maxOrder[0].max_order || 0) + 1;

        const [result] = await pool.execute(
            'INSERT INTO page_paragraphs (page_id, section_name, paragraph_text, display_order) VALUES (?, ?, ?, ?)',
            [page_id, section_name || 'main', paragraph_text, nextOrder]
        );

        res.json({ 
            message: 'Paragraph added successfully', 
            id: result.insertId,
            display_order: nextOrder
        });
    } catch (error) {
        console.error('Error adding paragraph:', error);
        res.status(500).json({ message: 'Failed to add paragraph' });
    }
});

// Add new heading  – one heading allowed per page
app.post('/api/add-heading', async (req, res) => {
  const { page_id, heading_text, heading_level, section_name } = req.body;

  const conn = await pool.getConnection();   
  try {
    await conn.beginTransaction();       

    await conn.execute(
      'DELETE FROM page_headings WHERE page_id = ?',
      [page_id]
    );

    const [result] = await conn.execute(
      `INSERT INTO page_headings
         (page_id, section_name, heading_text, heading_level, display_order)
       VALUES (?, ?, ?, ?, 1)`,
      [page_id, section_name || 'main', heading_text, heading_level || 'h1']
    );

    await conn.commit();
    res.json({ message: 'Heading added successfully', id: result.insertId });
  } catch (err) {
    await conn.rollback();
    console.error('Error adding heading:', err);
    res.status(500).json({ message: 'Failed to add heading' });
  } finally {
    conn.release();
  }
});


// Upload image
app.post('/api/upload-image', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const { page_id, alt_text, title, section_name } = req.body;

        
        const [mediaResult] = await pool.execute(
            'INSERT INTO media_library (file_name, original_name, file_path, file_type, file_size, mime_type, alt_text, title) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                req.file.filename,
                req.file.originalname,
                `/images/${req.file.filename}`,
                'image',
                req.file.size,
                req.file.mimetype,
                alt_text || '',
                title || ''
            ]
        );

        const mediaId = mediaResult.insertId;

        // Link to page if page_id provided
        if (page_id) {
            const [maxOrder] = await pool.execute(
                'SELECT MAX(display_order) as max_order FROM page_media WHERE page_id = ?',
                [page_id]
            );

            const nextOrder = (maxOrder[0].max_order || 0) + 1;

            await pool.execute(
                'INSERT INTO page_media (page_id, media_id, section_name, display_order) VALUES (?, ?, ?, ?)',
                [page_id, mediaId, section_name || 'main', nextOrder]
            );
        }

        res.json({ 
            message: 'Image uploaded successfully',
            media_id: mediaId,
            file_path: `/images/${req.file.filename}`
        });

    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({ message: 'Failed to upload image' });
    }
});

// Delete image
app.delete('/api/delete-image/:pmid', async (req, res) => {
    const { pmid } = req.params;

    try {
        
        const [[pageMedia]] = await pool.execute('SELECT * FROM page_media WHERE pmid = ?', [pmid]);

        if (!pageMedia) {
            return res.status(404).json({ message: 'Page media not found' });
        }

        const mediaId = pageMedia.media_id;

        
        await pool.execute('DELETE FROM page_media WHERE pmid = ?', [pmid]);

        
        const [[useCount]] = await pool.execute('SELECT COUNT(*) as count FROM page_media WHERE media_id = ?', [mediaId]);

        if (useCount.count === 0) {
            
            const [[image]] = await pool.execute('SELECT * FROM media_library WHERE mid = ?', [mediaId]);

            const filePath = path.join(__dirname, 'public', image.file_path.replace(/^\/?images\//, 'images/'));
            try {
                await fs.unlink(filePath);
            } catch (err) {
                console.warn("File may already be deleted:", err.message);
            }

            await pool.execute('DELETE FROM media_library WHERE mid = ?', [mediaId]);
        }

        res.json({ message: 'Image deleted successfully' });

    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({ message: 'Server error deleting image' });
    }
});


// Delete paragraph
app.delete('/api/delete-paragraph/:id', async (req, res) => {
    const { id } = req.params;

    try {
        await pool.execute('DELETE FROM page_paragraphs WHERE ppid = ?', [id]);
        res.json({ message: 'Paragraph deleted successfully' });
    } catch (error) {
        console.error('Error deleting paragraph:', error);
        res.status(500).json({ message: 'Failed to delete paragraph' });
    }
});

// Delete heading
app.delete('/api/delete-heading/:id', async (req, res) => {
    const { id } = req.params;

    try {
        await pool.execute('DELETE FROM page_headings WHERE phid = ?', [id]);
        res.json({ message: 'Heading deleted successfully' });
    } catch (error) {
        console.error('Error deleting heading:', error);
        res.status(500).json({ message: 'Failed to delete heading' });
    }
});

//--------------------------------------- Add New Page -----------------------------------//

app.post('/api/create-page', async (req, res) => {
    const { page_name, heading, paragraph, image_path } = req.body;

    if (!page_name) {
        return res.status(400).json({ message: 'Page name is required' });
    }

    try {
        
        const [result] = await pool.execute(
            'INSERT INTO pages (page_name,title) VALUES (?,?)',
            [page_name, heading || page_name]
        );
        const pageId = result.insertId;

        
        if (heading) {
            await pool.execute(
                'INSERT INTO page_headings (page_id, heading_text, section_name, display_order) VALUES (?, ?, ?, ?)',
                [pageId, heading, 'main', 1]
            );
        }

        if (paragraph) {
            await pool.execute(
                'INSERT INTO page_paragraphs (page_id, paragraph_text, section_name, display_order) VALUES (?, ?, ?, ?)',
                [pageId, paragraph, 'main', 1]
            );
        }

if (image_path) {
    const fileName = path.basename(image_path);
    const fullImagePath = path.join(__dirname, 'public', image_path);
    let fileSize = 0;

    try {
        const stats = fs.statSync(fullImagePath);
        fileSize = stats.size;
    } catch (err) {
        console.warn('Image file not found to get size:', err.message);
    }

    
    const [mediaResult] = await pool.execute(`
        INSERT INTO media_library (file_name, original_name, file_path, file_type, mime_type, file_size)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [fileName, fileName, image_path, 'image', 'image/jpeg', fileSize]
    );

    const mediaId = mediaResult.insertId;

    // Link to page
    await pool.execute(
        'INSERT INTO page_media (page_id, media_id, section_name, display_order) VALUES (?, ?, ?, ?)',
        [pageId, mediaId, 'main', 1]
    );
}


        
        const templatePath = path.join(__dirname, 'public', 'template.html');
        const newPagePath = path.join(__dirname, 'public', `${page_name}.html`);

        let content = fsp.readFileSync(templatePath, 'utf8');
        
        content = content.replace('</body>', `<script src="js/${page_name}.js"></script>\n</body>`);

        fsp.writeFileSync(newPagePath, content);

        res.json({ message: 'Page created successfully' });
    } catch (error) {
        console.error('Error creating page:', error);
        res.status(500).json({ message: 'Failed to create page' });
    }
});

app.get('/api/page-content/:pageName', async (req, res) => {
    const { pageName } = req.params;
    try {
        const [[page]] = await pool.execute('SELECT * FROM pages WHERE page_name = ?', [pageName]);
        if (!page) return res.status(404).json({ message: 'Page not found' });

        const pageId = page.pid;
        const [headings] = await pool.execute('SELECT * FROM page_headings WHERE page_id = ?', [pageId]);
        const [paragraphs] = await pool.execute('SELECT * FROM page_paragraphs WHERE page_id = ?', [pageId]);
        const [images] = await pool.execute(`
            SELECT m.* FROM page_media pm 
            JOIN media_library m ON pm.media_id = m.mid 
            WHERE pm.page_id = ?
        `, [pageId]);

        res.json({ headings, paragraphs, images });
    } catch (err) {
        console.error('Error loading page content:', err);
        res.status(500).json({ message: 'Failed to load page content' });
    }
});

//-----fetches all pages-------

app.get('/api/pages', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT title, slug FROM pages');
    res.json(rows);
  } catch (err) {
    console.error('Error fetching pages:', err);
    res.status(500).json({ error: 'Failed to load pages' });
  }
});


//----------Route Not Found------------

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

//--------------------------------------------------------------------------------------

// Serve login.html for the root path

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Serve admin_signup.html directly

app.get('/signup.html', (req, res) => { 
    res.sendFile(path.join(__dirname, 'public', 'signup.html')); 
});

// Serve admin-dashboard.html when accessed

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

app.get('/ourhistory.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'ourhistory.html'));
});

app.get('/api/pages', async (req, res) => {
  try {
    const [pages] = await pool.execute('SELECT page_name FROM pages');
    res.json({ pages });
  } catch (error) {
    console.error('Error fetching pages:', error);
    res.status(500).json({ message: 'Failed to load pages' });
  }
});


// ------------------------ Start the Server ------------------------

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Login page: http://localhost:3000/login.html'); 
    console.log('Signup page: http://localhost:3000/signup.html');
});
