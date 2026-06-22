CREATE DATABASE IF NOT EXISTS tirs_db;
USE tirs_db;

-- =========================================
-- ADMINS
-- =========================================
CREATE TABLE IF NOT EXISTS admins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_code VARCHAR(50) UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM(
        'SUPER_ADMIN',
        'ADMIN',
        'STAFF',
        'VIEWER'
    ) DEFAULT 'ADMIN',
    status ENUM(
        'ACTIVE',
        'INACTIVE'
    ) DEFAULT 'ACTIVE',
    must_change_password BOOLEAN DEFAULT TRUE,
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (created_by)
        REFERENCES admins(id)
        ON DELETE SET NULL
);

-- =========================================
-- DRIVERS / COLORUM
-- =========================================
CREATE TABLE IF NOT EXISTS drivers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    driver_code VARCHAR(50) UNIQUE,

    classification ENUM(
        'REGULAR',
        'SPECIAL',
        'COLORUM',
        'TEMPORARY'
    ) NOT NULL DEFAULT 'REGULAR',

    operator_name VARCHAR(255),

    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    suffix VARCHAR(50),

    birth_date DATE,
    gender ENUM('Male', 'Female'),

    contact_number VARCHAR(20),
    address TEXT,

    license_number VARCHAR(100),
    license_expiry DATE,

    photo_url TEXT,

    status ENUM(
        'ACTIVE',
        'INACTIVE',
        'SUSPENDED'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- =========================================
-- FRANCHISES
-- =========================================
CREATE TABLE IF NOT EXISTS franchises (
    id INT PRIMARY KEY AUTO_INCREMENT,

    franchise_code VARCHAR(50) UNIQUE,
    driver_id INT NOT NULL,

    franchise_number VARCHAR(100) UNIQUE NOT NULL,

    franchise_type ENUM(
        'REGULAR',
        'SPECIAL'
    ) DEFAULT 'REGULAR',

    toda_name VARCHAR(255),
    route_area TEXT,

    registration_date DATE,
    expiry_date DATE,

    status ENUM(
        'ACTIVE',
        'EXPIRED',
        'SUSPENDED'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE CASCADE
);

-- =========================================
-- VEHICLES
-- =========================================
CREATE TABLE IF NOT EXISTS vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,

    vehicle_code VARCHAR(50) UNIQUE,

    driver_id INT NOT NULL,
    franchise_id INT NULL,

    plate_number VARCHAR(100),
    motor_number VARCHAR(255),
    chassis_number VARCHAR(255),

    model_make VARCHAR(255),
    color VARCHAR(100),

    status ENUM(
        'REGISTERED',
        'UNREGISTERED',
        'COLORUM',
        'IMPOUNDED',
        'INACTIVE'
    ) DEFAULT 'REGISTERED',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE CASCADE,

    FOREIGN KEY (franchise_id)
        REFERENCES franchises(id)
        ON DELETE SET NULL
);

-- =========================================
-- ENFORCERS
-- =========================================
CREATE TABLE IF NOT EXISTS enforcers (
    id INT PRIMARY KEY AUTO_INCREMENT,

    enforcer_code VARCHAR(50) UNIQUE,

    first_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    last_name VARCHAR(100) NOT NULL,
    suffix VARCHAR(50),

    contact_number VARCHAR(20),
    address TEXT,

    photo_url TEXT,

    status ENUM(
        'ACTIVE',
        'INACTIVE',
        'SUSPENDED'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- =========================================
-- VIOLATION TYPES (MASTER LIST)
-- =========================================
CREATE TABLE IF NOT EXISTS violation_types (
    id INT PRIMARY KEY AUTO_INCREMENT,

    violation_code VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,

    group_name VARCHAR(255),

    offense_level INT DEFAULT 1,

    penalty_amount DECIMAL(10,2) DEFAULT 0,

    status ENUM(
        'ACTIVE',
        'INACTIVE'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- =========================================
-- APPREHENSIONS
-- =========================================
CREATE TABLE IF NOT EXISTS apprehensions (
    id INT PRIMARY KEY AUTO_INCREMENT,

    apprehension_code VARCHAR(50) UNIQUE,
    ticket_number VARCHAR(100) UNIQUE,

    driver_id INT NULL,
    vehicle_id INT NULL,

    unregistered_name VARCHAR(255) NULL,
    unregistered_contact VARCHAR(20) NULL,
    unregistered_address TEXT NULL,

    apprehension_date DATETIME NOT NULL,
    location TEXT,

    violator_type ENUM(
        'REGISTERED_DRIVER',
        'COLORUM',
        'UNREGISTERED_PERSON'
    ) DEFAULT 'REGISTERED_DRIVER',

    total_penalty DECIMAL(10,2) DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 0,

    status ENUM(
        'NEW',
        'ON_PROCESS',
        'PAID',
        'SETTLED',
        'DONE',
        'CANCELLED',
        'DISPUTED'
    ) DEFAULT 'NEW',

    remarks TEXT,

    created_by_admin_id INT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE SET NULL,

    FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(id)
        ON DELETE SET NULL,

    FOREIGN KEY (created_by_admin_id)
        REFERENCES admins(id)
        ON DELETE SET NULL
);

-- =========================================
-- APPREHENSION VIOLATIONS
-- =========================================
CREATE TABLE IF NOT EXISTS apprehension_violations (
    id INT PRIMARY KEY AUTO_INCREMENT,

    apprehension_id INT NOT NULL,
    violation_type_id INT NOT NULL,

    penalty_amount DECIMAL(10,2) DEFAULT 0,

    remarks TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (apprehension_id)
        REFERENCES apprehensions(id)
        ON DELETE CASCADE,

    FOREIGN KEY (violation_type_id)
        REFERENCES violation_types(id)
        ON DELETE RESTRICT
);

-- =========================================
-- APPREHENSION ENFORCERS
-- =========================================
CREATE TABLE IF NOT EXISTS apprehension_enforcers (
    id INT PRIMARY KEY AUTO_INCREMENT,

    apprehension_id INT NOT NULL,
    enforcer_id INT NOT NULL,

    commission_share DECIMAL(10,2) DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (apprehension_id)
        REFERENCES apprehensions(id)
        ON DELETE CASCADE,

    FOREIGN KEY (enforcer_id)
        REFERENCES enforcers(id)
        ON DELETE RESTRICT
);

-- =========================================
-- APPREHENSION ASSIGNMENTS / PROCESSORS
-- =========================================
CREATE TABLE IF NOT EXISTS apprehension_assignments (
    id INT PRIMARY KEY AUTO_INCREMENT,

    apprehension_id INT NOT NULL,
    admin_id INT NOT NULL,

    notes TEXT,

    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (apprehension_id)
        REFERENCES apprehensions(id)
        ON DELETE CASCADE,

    FOREIGN KEY (admin_id)
        REFERENCES admins(id)
        ON DELETE CASCADE,

    UNIQUE KEY unique_apprehension_admin (apprehension_id, admin_id)
);

-- =========================================
-- TRANSACTIONS
-- =========================================
CREATE TABLE IF NOT EXISTS transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,

    transaction_code VARCHAR(50) UNIQUE,

    apprehension_id INT NOT NULL,

    amount_paid DECIMAL(10,2) DEFAULT 0,

    payment_method ENUM(
        'CASH',
        'GCASH',
        'BANK_TRANSFER',
        'OTHER'
    ) DEFAULT 'CASH',

    or_number VARCHAR(100),

    action_taken TEXT,
    remarks TEXT,

    paid_at DATETIME,

    created_by_admin_id INT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (apprehension_id)
        REFERENCES apprehensions(id)
        ON DELETE CASCADE,

    FOREIGN KEY (created_by_admin_id)
        REFERENCES admins(id)
        ON DELETE SET NULL
);

-- =========================================
-- SYSTEM SETTINGS
-- =========================================
CREATE TABLE IF NOT EXISTS system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,

    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NULL,
    description TEXT NULL,

    updated_by_admin_id INT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (updated_by_admin_id)
        REFERENCES admins(id)
        ON DELETE SET NULL
);

-- Default commission / incentive rate
INSERT IGNORE INTO system_settings (
    setting_key,
    setting_value,
    description
) VALUES (
    'apprehension_commission_rate',
    '0.20',
    'Default incentive/commission rate used for apprehension enforcer commission.'
);

-- =========================================
-- TODA ORGANIZATIONS
-- =========================================
CREATE TABLE IF NOT EXISTS todas (
    id INT PRIMARY KEY AUTO_INCREMENT,

    toda_code VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,
    barangay VARCHAR(255) NOT NULL,

    status ENUM(
        'ACTIVE',
        'INACTIVE'
    ) DEFAULT 'ACTIVE',

    created_by_admin_id INT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (created_by_admin_id)
        REFERENCES admins(id)
        ON DELETE SET NULL
);

-- =========================================
-- TODA OFFICERS
-- =========================================
CREATE TABLE IF NOT EXISTS toda_officers (
    id INT PRIMARY KEY AUTO_INCREMENT,

    toda_id INT NOT NULL,

    position ENUM(
        'PRESIDENT',
        'VICE_PRESIDENT',
        'SECRETARY',
        'TREASURER',
        'OTHER'
    ) NOT NULL,

    full_name VARCHAR(255) NOT NULL,
    contact_number VARCHAR(20) NULL,
    address TEXT NULL,

    status ENUM(
        'ACTIVE',
        'INACTIVE'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (toda_id)
        REFERENCES todas(id)
        ON DELETE CASCADE
);

-- =========================================
-- TODA MEMBERS
-- =========================================
CREATE TABLE IF NOT EXISTS toda_members (
    id INT PRIMARY KEY AUTO_INCREMENT,

    toda_id INT NOT NULL,

    full_name VARCHAR(255) NOT NULL,
    contact_number VARCHAR(20) NULL,
    address TEXT NULL,

    driver_id INT NULL,

    status ENUM(
        'ACTIVE',
        'INACTIVE'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (toda_id)
        REFERENCES todas(id)
        ON DELETE CASCADE,

    FOREIGN KEY (driver_id)
        REFERENCES drivers(id)
        ON DELETE SET NULL
);

-- =========================================
-- AUDIT LOGS
-- =========================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,

    admin_id INT,

    module_name VARCHAR(255),
    action_type VARCHAR(255),

    description TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (admin_id)
        REFERENCES admins(id)
        ON DELETE SET NULL
);