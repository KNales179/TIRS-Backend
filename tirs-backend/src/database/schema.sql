CREATE DATABASE IF NOT EXISTS tirs_db;
USE tirs_db;

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(255) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role ENUM('admin','staff','enforcer','viewer') DEFAULT 'viewer',
    status ENUM('active','inactive') DEFAULT 'active',
    last_login_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE enforcers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE,
    enforcer_code VARCHAR(100) UNIQUE,
    first_name VARCHAR(100),
    middle_name VARCHAR(100),
    last_name VARCHAR(100),
    suffix VARCHAR(50),
    contact_number VARCHAR(50),
    address TEXT,
    position VARCHAR(100),
    assigned_area VARCHAR(255),
    profile_photo TEXT,
    status ENUM('active','inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE drivers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    driver_code VARCHAR(100) UNIQUE,
    first_name VARCHAR(100),
    middle_name VARCHAR(100),
    last_name VARCHAR(100),
    suffix VARCHAR(50),
    birth_date DATE,
    gender VARCHAR(20),
    contact_number VARCHAR(50),
    address TEXT,
    license_number VARCHAR(100),
    license_expiry DATE,
    profile_photo TEXT,
    status ENUM('active','flagged','suspended') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE franchises (
    id INT PRIMARY KEY AUTO_INCREMENT,
    franchise_number VARCHAR(100) UNIQUE,
    operator_name VARCHAR(255),
    toda_name VARCHAR(255),
    route_area VARCHAR(255),
    registration_date DATE,
    expiry_date DATE,
    status ENUM('active','expired','suspended','cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE driver_franchises (
    id INT PRIMARY KEY AUTO_INCREMENT,
    driver_id INT NOT NULL,
    franchise_id INT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    assigned_date DATE,
    status ENUM('active','inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(id),
    FOREIGN KEY (franchise_id) REFERENCES franchises(id)

);

CREATE TABLE vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    franchise_id INT,
    plate_number VARCHAR(100),
    body_number VARCHAR(100),
    motor_number VARCHAR(100),
    chassis_number VARCHAR(100),
    make VARCHAR(100),
    model VARCHAR(100),
    year_model VARCHAR(20),
    color VARCHAR(50),
    or_number VARCHAR(100),
    cr_number VARCHAR(100),
    registration_expiry DATE,
    status ENUM('active','inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (franchise_id) REFERENCES franchises(id)
);

CREATE TABLE violation_types (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    default_penalty_amount DECIMAL(10,2) DEFAULT 0,
    status ENUM('active','inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE violations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    violation_number VARCHAR(100) UNIQUE,
    driver_id INT,
    franchise_id INT,
    vehicle_id INT,
    enforcer_id INT,
    violation_type_id INT,
    violation_date DATE,
    violation_time TIME,
    location VARCHAR(255),
    description TEXT,
    penalty_amount DECIMAL(10,2),
    status ENUM(
        'pending',
        'under_review',
        'approved',
        'paid',
        'resolved',
        'dismissed',
        'escalated'
    ) DEFAULT 'pending',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(id),
    FOREIGN KEY (franchise_id) REFERENCES franchises(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (enforcer_id) REFERENCES enforcers(id),
    FOREIGN KEY (violation_type_id) REFERENCES violation_types(id)
);


CREATE TABLE violation_status_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    violation_id INT,
    old_status VARCHAR(100),
    new_status VARCHAR(100),
    changed_by_user_id INT,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (violation_id) REFERENCES violations(id),
    FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
);

CREATE TABLE transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transaction_number VARCHAR(100) UNIQUE,
    driver_id INT,
    franchise_id INT,
    violation_id INT NULL,
    transaction_type ENUM(
        'registration',
        'renewal',
        'violation_payment',
        'franchise_fee',
        'other'
    ) DEFAULT 'other',
    amount DECIMAL(10,2),
    payment_method VARCHAR(100),
    reference_number VARCHAR(255),
    transaction_date DATETIME,
    remarks TEXT,
    created_by_user_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES drivers(id),
    FOREIGN KEY (franchise_id) REFERENCES franchises(id),
    FOREIGN KEY (violation_id) REFERENCES violations(id),
    FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(255),
    module VARCHAR(255),
    record_id INT,
    description TEXT,
    ip_address VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);