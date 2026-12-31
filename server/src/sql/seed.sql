-- =====================================================================
-- TyreTrack demo seed data (runs only when the vehicles table is empty)
-- =====================================================================

USE tyretrack;

-- ---------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------
INSERT INTO vehicles
  (id, name, make, model, year, plate, vehicle_type, fuel_type, odometer_km,
   recommended_front_psi, recommended_rear_psi, rotation_interval_km, is_primary)
VALUES
  (1, 'City ZX',        'Honda',    'City',    2021, 'TN01AB1234', 'sedan', 'petrol', 48250, 33.0, 32.0, 10000, 1),
  (2, 'Nexon XZ+',      'Tata',     'Nexon',   2022, 'TN09CD5678', 'suv',   'diesel', 36500, 35.0, 33.0, 10000, 0),
  (3, 'Bolero B6',      'Mahindra', 'Bolero',  2019, 'TN02EF9012', 'suv',   'diesel', 92400, 32.0, 32.0, 8000,  0);

-- ---------------------------------------------------------------------
-- Tyres
-- ---------------------------------------------------------------------
INSERT INTO tyres
  (id, vehicle_id, position, status, brand, model, size_spec, serial_number, category,
   expected_lifespan_km, dot_code, manufactured_at, installed_at, installed_odometer_km,
   current_km, initial_tread_mm, current_tread_mm, wear_rate_mm_per_1000km,
   estimated_remaining_km, last_pressure_psi, target_pressure_psi, last_checked_at,
   last_rotated_at, last_rotated_km, purchase_cost, retired_at, retired_reason)
VALUES
  -- Vehicle 1 : Honda City (one worn pair, one low-pressure tyre, rotation due)
  (1, 1, 'FL', 'active', 'Michelin', 'Primacy 4', '195/65 R15', 'MICH-P4-100241', 'highway',
   60000, '0522', '2022-02-01', '2022-03-12', 12000, 36250, 8.00, 5.60, 0.120,
   33333, 32.0, 33.0, '2026-12-20', '2026-06-10', 38000, 6800.00, NULL, NULL),
  (2, 1, 'FR', 'active', 'Michelin', 'Primacy 4', '195/65 R15', 'MICH-P4-100242', 'highway',
   60000, '0522', '2022-02-01', '2022-03-12', 12000, 36250, 8.00, 5.20, 0.120,
   30000, 28.5, 33.0, '2026-12-20', '2026-06-10', 38000, 6800.00, NULL, NULL),
  (3, 1, 'RL', 'active', 'Michelin', 'Primacy 4', '195/65 R15', 'MICH-P4-100243', 'highway',
   60000, '0522', '2022-02-01', '2022-03-12', 12000, 36250, 8.00, 3.10, 0.120,
   12500, 31.0, 32.0, '2026-12-20', '2026-06-10', 38000, 6800.00, NULL, NULL),
  (4, 1, 'RR', 'active', 'Michelin', 'Primacy 4', '195/65 R15', 'MICH-P4-100244', 'highway',
   60000, '0522', '2022-02-01', '2022-03-12', 12000, 36250, 8.00, 2.40, 0.120,
   6667,  30.0, 32.0, '2026-12-20', '2026-06-10', 38000, 6800.00, NULL, NULL),
  (5, 1, 'SPARE', 'active', 'JK Tyre', 'Spare Saver', 'T125/80 D15', NULL, 'spare_compact',
   NULL, '0522', '2022-02-01', '2022-03-12', 12000, 0, 8.00, 8.00, 0.000,
   60000, 60.0, 60.0, '2026-12-20', NULL, 0, 0.00, NULL, NULL),

  -- Vehicle 2 : Tata Nexon (one aged tyre, one under-inflated)
  (6, 2, 'FL', 'active', 'CEAT', 'SecuraDrive', '215/60 R16', 'CEAT-SD-558810', 'highway',
   55000, '1821', '2021-05-01', '2021-06-18', 4000, 32500, 8.20, 6.40, 0.100,
   48000, 35.0, 35.0, '2026-12-18', '2026-07-14', 30000, 7400.00, NULL, NULL),
  (7, 2, 'FR', 'active', 'CEAT', 'SecuraDrive', '215/60 R16', 'CEAT-SD-558811', 'highway',
   55000, '1222', '2022-03-20', '2022-04-02', 9000, 27500, 8.20, 6.10, 0.100,
   45000, 35.0, 35.0, '2026-12-18', '2026-07-14', 30000, 7400.00, NULL, NULL),
  (8, 2, 'RL', 'active', 'CEAT', 'SecuraDrive', '215/60 R16', 'CEAT-SD-558812', 'highway',
   55000, '1222', '2022-03-20', '2022-04-02', 9000, 27500, 8.20, 5.80, 0.100,
   42000, 33.0, 33.0, '2026-12-18', '2026-07-14', 30000, 7400.00, NULL, NULL),
  (9, 2, 'RR', 'active', 'CEAT', 'SecuraDrive', '215/60 R16', 'CEAT-SD-558813', 'highway',
   55000, '1222', '2022-03-20', '2022-04-02', 9000, 27500, 8.20, 5.90, 0.100,
   43000, 26.0, 33.0, '2026-12-18', '2026-07-14', 30000, 7400.00, NULL, NULL),

  -- Vehicle 3 : Mahindra Bolero (hard-wearing fleet tyres, two critical, rotation due)
  (10, 3, 'FL', 'active', 'MRF', 'Wanderer A/T', '215/75 R15', 'MRF-WA-771201', 'all_terrain',
   50000, '4020', '2020-10-01', '2020-11-10', 25000, 67400, 9.00, 4.20, 0.180,
   14444, 31.0, 32.0, '2026-12-22', '2026-05-02', 82000, 8200.00, NULL, NULL),
  (11, 3, 'FR', 'active', 'MRF', 'Wanderer A/T', '215/75 R15', 'MRF-WA-771202', 'all_terrain',
   50000, '4020', '2020-10-01', '2020-11-10', 25000, 67400, 9.00, 3.80, 0.180,
   12222, 32.0, 32.0, '2026-12-22', '2026-05-02', 82000, 8200.00, NULL, NULL),
  (12, 3, 'RL', 'active', 'Apollo', 'Apterra AT2', '215/75 R15', 'APO-AT-330987', 'all_terrain',
   50000, '0823', '2023-02-15', '2023-03-01', 55000, 37400, 9.00, 1.40, 0.180,
   0, 28.0, 32.0, '2026-12-22', '2026-05-02', 82000, 7900.00, NULL, NULL),
  (13, 3, 'RR', 'active', 'Apollo', 'Apterra AT2', '215/75 R15', 'APO-AT-330988', 'all_terrain',
   50000, '0823', '2023-02-15', '2023-03-01', 55000, 37400, 9.00, 1.80, 0.180,
   1111, 29.0, 32.0, '2026-12-22', '2026-05-02', 82000, 7900.00, NULL, NULL),
  (14, 3, 'RR_OUTER', 'retired', 'MRF', 'Wanderer A/T', '215/75 R15', 'MRF-WA-665544', 'all_terrain',
   50000, '2219', '2019-05-20', '2019-07-01', 5000, 87000, 9.00, 2.00, 0.180,
   0, 0.0, 32.0, '2026-09-14', '2026-05-02', 82000, 8200.00, '2026-09-14', 'Sidewall puncture beyond repair');

-- ---------------------------------------------------------------------
-- Maintenance / service history
-- ---------------------------------------------------------------------
INSERT INTO maintenance_logs
  (vehicle_id, type, odometer_km, performed_at, cost, service_center, description, notes)
VALUES
  (1, 'rotation',            38000, '2026-06-10',  600.00, 'Madras Tyre Care, Anna Nagar', '5-tyre rotation and pressure check', 'Front tyres moved to rear; spare included in rotation pattern.'),
  (1, 'alignment',           44500, '2026-09-20',  800.00, 'Madras Tyre Care, Anna Nagar', 'Four-wheel alignment', 'Toe corrected; camber within spec.'),
  (1, 'pressure_inspection', 46900, '2026-11-05',    0.00, 'Home check',                   'Routine cold pressure top-up',        'All tyres set to door-jamb values.'),
  (1, 'puncture_repair',     48100, '2026-12-18',  350.00, 'Quick Tyre Clinic, T Nagar',   'Puncture repair on FR tyre',           'Internal patch; pressure stable after repair.'),

  (2, 'rotation',            30000, '2026-07-14',  650.00, 'Nexon Service Hub, OMR',       'Front-to-rear rotation',              'Directional tyres kept on same side.'),
  (2, 'balancing',           34000, '2026-10-02',  700.00, 'Nexon Service Hub, OMR',       'Wheel balancing after vibration',     '15g weight added to FL.'),
  (2, 'tread_inspection',    36200, '2026-12-20',    0.00, 'Home check',                   'Monthly tread depth measurement',     'FL tyre shows age cracking near shoulder.'),

  (3, 'rotation',            82000, '2026-05-02',   700.00, 'Highway Tyre Works, Guindy',   'Dual-wheel rotation',                 'Outer rear positions inspected.'),
  (3, 'alignment',           86000, '2026-08-08',   900.00, 'Highway Tyre Works, Guindy',   'Alignment after suspension work',     'Steering centred.'),
  (3, 'puncture_repair',     90500, '2026-11-11',   450.00, 'Highway Tyre Works, Guindy',   'Puncture repair on RL',               'Plug + patch combo.'),
  (3, 'replacement',         92100, '2026-12-22', 9800.00, 'Highway Tyre Works, Guindy',   'Replaced two worn rear tyres',        'Two Apollo Apterra fitted; alignment scheduled after 500 km.'),
  (3, 'tread_inspection',    92350, '2026-12-28',    0.00, 'Fleet yard',                   'Pre-trip tread and pressure check',   'RL/RR still below 2 mm - flagged for immediate replacement.');
