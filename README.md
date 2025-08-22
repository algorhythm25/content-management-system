# Robust Content Management System (CMS)

A simple **Content Management System (CMS)** built with **Node.js, MySQL, HTML, CSS, and JavaScript**.  
This project allows admins to manage website content (headings, paragraphs, images, contact info, etc.) dynamically from a dashboard, with changes reflected on the live site.

---

## 🚀 Features
- 📝 Add, edit, and delete **headings, paragraphs, and images**
- 📂 Create and manage **dynamic pages** from the admin dashboard
- 🔒 Secure database integration using MySQL
- 🌐 Responsive frontend with HTML, CSS, and JavaScript
- ⚡ REST API for content operations
- 🔑 Environment variables for sensitive configurations (`.env` support)

---

## 🛠️ Tech Stack
- **Frontend:** HTML, CSS, JavaScript  
- **Backend:** Node.js (Express.js)  
- **Database:** MySQL  
- **Other Tools:** npm, Git, VS Code  

---

## 📂 Project Structure
```
project-root/
│
├── public/         # Static files (HTML, CSS, JS, images)
├── routes/         # Express routes (API endpoints)
├── models/         # Database models/queries
├── middleware/     # Authentication & access control
├── uploads/        # Uploaded images (gitignored)
├── .gitignore
├── server.js       # Main server file
├── package.json
└── README.md
```


---

## ⚙️ Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name
```
### 2. Install Dependencies
```bash
npm install
```
### 3. Configure Enviroment Variables
Create a .env file in the project root:
```bash
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=yourdbname
PORT=3000

# Auth
JWT_SECRET=your_jwt_secret_key
SESSION_SECRET=your_session_secret_key

# File upload
UPLOAD_DIR=uploads/
```

### 4. Setup the database
- Open MYSQL and create a database:
  ```bash
  CREATE DATABASE yourdbname;
  ```
- Write this schema
  ```bash
  -- Table: admins

  DROP TABLE IF EXISTS admins;

  CREATE TABLE admins (
  id int NOT NULL AUTO_INCREMENT,
  username varchar(255) NOT NULL,
  email varchar(255) NOT NULL,
  password varchar(255) NOT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY username (username),
  UNIQUE KEY email (email)
  );

  -- Table: contacts

  DROP TABLE IF EXISTS contacts;

  CREATE TABLE contacts (
  cid int NOT NULL AUTO_INCREMENT,
  contact_group_id int DEFAULT NULL,
  sub_label varchar(255) DEFAULT NULL,
  additional_info text,
  contact_type enum('email','phone','address','website','social_media','fax') NOT NULL,
  contact_category varchar(100) NOT NULL,
  contact_label varchar(255) NOT NULL,
  contact_value varchar(255) NOT NULL,
  contact_url varchar(500) DEFAULT NULL,
  department varchar(100) DEFAULT NULL,
  is_primary tinyint(1) DEFAULT '1',
  is_active tinyint(1) DEFAULT '1',
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (cid)
  );

  -- Table: feedback

  DROP TABLE IF EXISTS feedback;

  CREATE TABLE feedback (
  fid int NOT NULL AUTO_INCREMENT,
  fname varchar(255) NOT NULL,
  faddress text,
  fcountry varchar(100) DEFAULT NULL,
  femail varchar(255) DEFAULT NULL,
  fphone1 varchar(50) DEFAULT NULL,
  fphone2 varchar(50) DEFAULT NULL,
  ffax varchar(50) DEFAULT NULL,
  feedback_details text NOT NULL,
  submission_date timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (fid)
  );

  -- Table: media_library

  DROP TABLE IF EXISTS media_library;

  CREATE TABLE media_library (
  mid int NOT NULL AUTO_INCREMENT,
  file_name varchar(255) NOT NULL,
  original_name varchar(255) NOT NULL,
  file_path varchar(500) DEFAULT NULL,
  file_type enum('image','video','document','audio') NOT NULL,
  file_size int NOT NULL,
  mime_type varchar(100) NOT NULL,
  alt_text varchar(255) DEFAULT NULL,
  title varchar(255) DEFAULT NULL,
  description text,
  uplodaded_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (mid)
  );

  -- Table: page_contact

  DROP TABLE IF EXISTS page_contact;

  CREATE TABLE page_contact (
  pcid int NOT NULL AUTO_INCREMENT,
  page_id int NOT NULL,
  contact_id int NOT NULL,
  section_name varchar(100) NOT NULL,
  display_order int NOT NULL,
  PRIMARY KEY (pcid),
  KEY page_id (page_id),
  KEY contact_id (contact_id),
  CONSTRAINT page_contact_ibfk_1 FOREIGN KEY (page_id) REFERENCES pages (pid) ON DELETE CASCADE,
  CONSTRAINT page_contact_ibfk_2 FOREIGN KEY (contact_id) REFERENCES contacts (cid) ON DELETE CASCADE
  );

  -- Table: page_headings

  DROP TABLE IF EXISTS page_headings;

  CREATE TABLE page_headings (
  phid int NOT NULL AUTO_INCREMENT,
  page_id int NOT NULL,
  section_name varchar(100) NOT NULL,
  heading_text varchar(500) NOT NULL,
  heading_level enum('h1','h2','h3','h4','h5','h6') DEFAULT 'h1',
  display_order int NOT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (phid),
  KEY page_id (page_id),
  CONSTRAINT page_headings_ibfk_1 FOREIGN KEY (page_id) REFERENCES pages (pid) ON DELETE CASCADE
  );

  -- Table: page_media

  DROP TABLE IF EXISTS page_media;

  CREATE TABLE page_media (
  pmid int NOT NULL AUTO_INCREMENT,
  page_id int NOT NULL,
  media_id int NOT NULL,
  section_name varchar(100) NOT NULL,
  display_order int NOT NULL,
  custom_alt_text varchar(255) DEFAULT NULL,
  custom_title varchar(255) DEFAULT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (pmid),
  KEY page_id (page_id),
  KEY media_id (media_id),
  CONSTRAINT page_media_ibfk_1 FOREIGN KEY (page_id) REFERENCES pages (pid) ON DELETE CASCADE,
  CONSTRAINT page_media_ibfk_2 FOREIGN KEY (media_id) REFERENCES media_library (mid) ON DELETE CASCADE
  );

  -- Table: page_paragraphs

  DROP TABLE IF EXISTS page_paragraphs;

  CREATE TABLE page_paragraphs (
  ppid int NOT NULL AUTO_INCREMENT,
  page_id int NOT NULL,
  section_name varchar(100) NOT NULL,
  paragraph_text text NOT NULL,
  display_order int NOT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (ppid),
  KEY page_id (page_id),
  CONSTRAINT page_paragraphs_ibfk_1 FOREIGN KEY (page_id) REFERENCES pages (pid) ON DELETE CASCADE
  );

  -- Table: pages

  DROP TABLE IF EXISTS pages;

  CREATE TABLE pages (
  pid int NOT NULL AUTO_INCREMENT,
  page_name varchar(100) NOT NULL,
  title varchar(255) NOT NULL,
  meta_description text,
  is_active tinyint(1) DEFAULT '1',
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  slug varchar(255) DEFAULT NULL,
  PRIMARY KEY (pid),
  UNIQUE KEY page_name (page_name)
  );
  ```
  ### 5. Start the server
  ```bash
    npm start
  ```
  Your site should now run at: http://localhost:3000

## 🚀 Future Enhancements

- Multi-admin support with role hierarchy
- Rich text editor for content
- AI integration

## ⚡Author
Onkar Deepak Gangurde
