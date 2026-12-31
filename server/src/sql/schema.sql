-- =====================================================================
-- TyreTrack database schema (MySQL 8.0+, InnoDB, utf8mb4)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS tyretrack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tyretrack;

-- ---------------------------------------------------------------------
-- Users (Authentication & Password Reset)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name                   VARCHAR(80)  NOT NULL,
  email                  VARCHAR(120) NOT NULL,
  phone                  VARCHAR(25)  NULL,
  password_hash          VARCHAR(255) NOT NULL,
  role                   ENUM('owner','manager','driver') NOT NULL DEFAULT 'owner',
  distance_unit          ENUM('km','mi') NOT NULL DEFAULT 'km',
  pressure_unit          ENUM('psi','bar','kpa') NOT NULL DEFAULT 'psi',
  email_alerts           TINYINT(1)   NOT NULL DEFAULT 1,
  rotation_reminders     TINYINT(1)   NOT NULL DEFAULT 1,
  reset_token_hash       VARCHAR(64)  NULL,
  reset_token_expires_at DATETIME     NULL,
  created_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_email (email),
  KEY idx_user_reset_token (reset_token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
  id                       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name                     VARCHAR(80)  NOT NULL,
  make                     VARCHAR(50)  NOT NULL,
  model                    VARCHAR(50)  NOT NULL,
  year                     SMALLINT     NOT NULL,
  plate                    VARCHAR(20)  NULL,
  vehicle_type             ENUM('sedan','hatchback','suv','truck','van','motorcycle','other')
                                         NOT NULL DEFAULT 'sedan',
  fuel_type                ENUM('petrol','diesel','electric','hybrid','cng','lpg','other')
                                         NOT NULL DEFAULT 'petrol',
  odometer_km              INT UNSIGNED NOT NULL DEFAULT 0,
  recommended_front_psi    DECIMAL(4,1) NOT NULL DEFAULT 33.0,
  recommended_rear_psi     DECIMAL(4,1) NOT NULL DEFAULT 32.0,
  rotation_interval_km     INT UNSIGNED NOT NULL DEFAULT 10000,
  is_primary               TINYINT(1)   NOT NULL DEFAULT 0,
  created_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicle_plate (plate),
  KEY idx_vehicle_primary (is_primary),
  CONSTRAINT chk_vehicle_year CHECK (year BETWEEN 1950 AND 2100),
  CONSTRAINT chk_vehicle_odo  CHECK (odometer_km >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Tyres
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tyres (
  id                          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_id                  INT UNSIGNED NOT NULL,
  position                    ENUM('FL','FR','ML','MR','RL','RR','RL_OUTER','RR_OUTER','SPARE','SPARE_2') NULL,
  status                      ENUM('active','retired') NOT NULL DEFAULT 'active',
  brand                       VARCHAR(60)  NOT NULL,
  model                       VARCHAR(60)  NOT NULL DEFAULT '',
  size_spec                   VARCHAR(30)  NOT NULL DEFAULT '',
  serial_number               VARCHAR(50)  NULL,
  category                    ENUM('all_season','summer','winter','all_terrain','highway','performance','spare_compact','other')
                                           NOT NULL DEFAULT 'all_season',
  expected_lifespan_km        INT UNSIGNED NULL,
  dot_code                    VARCHAR(20)  NULL,
  manufactured_at             DATE         NULL,
  installed_at                DATE         NULL,
  installed_odometer_km       INT UNSIGNED NOT NULL DEFAULT 0,
  current_km                  INT UNSIGNED NOT NULL DEFAULT 0,
  initial_tread_mm            DECIMAL(4,2) NOT NULL DEFAULT 8.00,
  current_tread_mm            DECIMAL(4,2) NOT NULL DEFAULT 8.00,
  wear_rate_mm_per_1000km     DECIMAL(5,3) NOT NULL DEFAULT 0.120,
  estimated_remaining_km      INT UNSIGNED NOT NULL DEFAULT 50000,
  last_pressure_psi           DECIMAL(5,1) NOT NULL DEFAULT 0.0,
  target_pressure_psi         DECIMAL(5,1) NOT NULL DEFAULT 33.0,
  last_checked_at             DATE         NULL,
  last_rotated_at             DATE         NULL,
  last_rotated_km             INT UNSIGNED NOT NULL DEFAULT 0,
  purchase_cost               DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  retired_at                  DATE         NULL,
  retired_reason              VARCHAR(200) NULL,
  created_at                  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tyre_serial (serial_number),
  KEY idx_tyre_vehicle (vehicle_id, status, position),
  KEY idx_tyre_status_tread (status, current_tread_mm),
  CONSTRAINT fk_tyre_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES vehicles (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_tread_current CHECK (current_tread_mm BETWEEN 0 AND 20),
  CONSTRAINT chk_tread_initial CHECK (initial_tread_mm BETWEEN 1.6 AND 20),
  CONSTRAINT chk_pressure CHECK (last_pressure_psi BETWEEN 0 AND 150)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Maintenance / service history
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maintenance_logs (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_id        INT UNSIGNED NOT NULL,
  type              ENUM('rotation','alignment','balancing','puncture_repair','replacement',
                         'pressure_inspection','tread_inspection','servicing','other') NOT NULL,
  odometer_km       INT UNSIGNED NOT NULL DEFAULT 0,
  performed_at      DATE         NOT NULL,
  cost              DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  service_center    VARCHAR(100) NOT NULL DEFAULT '',
  description       VARCHAR(300) NOT NULL DEFAULT '',
  notes             VARCHAR(500) NOT NULL DEFAULT '',
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_maint_vehicle_date (vehicle_id, performed_at),
  KEY idx_maint_type_date (type, performed_at),
  CONSTRAINT fk_maint_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES vehicles (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_maint_odo CHECK (odometer_km >= 0),
  CONSTRAINT chk_maint_cost CHECK (cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Pressure readings history
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pressure_readings (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_id          INT UNSIGNED NOT NULL,
  tyre_id             INT UNSIGNED NOT NULL,
  position            ENUM('FL','FR','ML','MR','RL','RR','RL_OUTER','RR_OUTER','SPARE','SPARE_2') NULL,
  pressure_psi        DECIMAL(5,1) NOT NULL,
  pressure_bar        DECIMAL(4,2) NOT NULL,
  target_pressure_psi DECIMAL(5,1) NOT NULL DEFAULT 33.0,
  status              ENUM('low','normal','high','unknown') NOT NULL DEFAULT 'normal',
  recorded_at         DATE         NOT NULL,
  notes               VARCHAR(250) NOT NULL DEFAULT '',
  created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pr_vehicle_date (vehicle_id, recorded_at),
  KEY idx_pr_tyre_date (tyre_id, recorded_at),
  KEY idx_pr_pos_date (position, recorded_at),
  CONSTRAINT fk_pr_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES vehicles (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pr_tyre FOREIGN KEY (tyre_id)
    REFERENCES tyres (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Tread depth & wear history
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tread_readings (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_id        INT UNSIGNED NOT NULL,
  tyre_id           INT UNSIGNED NOT NULL,
  position          ENUM('FL','FR','ML','MR','RL','RR','RL_OUTER','RR_OUTER','SPARE','SPARE_2') NULL,
  tread_mm          DECIMAL(4,2) NOT NULL,
  odometer_km       INT UNSIGNED NOT NULL DEFAULT 0,
  condition_status  ENUM('good','monitor','replace_soon','critical') NOT NULL DEFAULT 'good',
  recorded_at       DATE         NOT NULL,
  notes             VARCHAR(250) NOT NULL DEFAULT '',
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tr_vehicle_date (vehicle_id, recorded_at),
  KEY idx_tr_tyre_date (tyre_id, recorded_at),
  KEY idx_tr_pos_date (position, recorded_at),
  CONSTRAINT fk_tr_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES vehicles (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tr_tyre FOREIGN KEY (tyre_id)
    REFERENCES tyres (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- AI Tyre Photo Analyses (stores only real model responses, never fake)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tyre_photo_analyses (
  id                       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_id               INT UNSIGNED NULL,
  tyre_id                  INT UNSIGNED NULL,
  file_name                VARCHAR(160) NOT NULL DEFAULT '',
  mime_type                VARCHAR(50)  NOT NULL,
  provider                 VARCHAR(40)  NOT NULL DEFAULT 'gemini',
  model                    VARCHAR(60)  NOT NULL DEFAULT 'gemini-2.0-flash',
  is_tyre_tread            TINYINT(1)   NOT NULL DEFAULT 1,
  estimated_condition      ENUM('good','monitor','replace_soon','critical','uncertain') NOT NULL DEFAULT 'uncertain',
  estimated_tread_range_mm VARCHAR(40)  NULL,
  confidence_pct           TINYINT UNSIGNED NOT NULL DEFAULT 0,
  confidence_level         ENUM('low','medium','high') NOT NULL DEFAULT 'low',
  observations             TEXT         NOT NULL,
  limitations              TEXT         NOT NULL,
  created_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tpa_tyre (tyre_id, created_at),
  CONSTRAINT fk_tpa_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES vehicles (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_tpa_tyre FOREIGN KEY (tyre_id)
    REFERENCES tyres (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
