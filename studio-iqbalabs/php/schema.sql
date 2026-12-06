-- Opsional. Aplikasi membuat tabel ini sendiri saat pertama dijalankan.
-- Impor manual lewat phpMyAdmin hanya kalau mau memastikan tabelnya ada duluan.
CREATE TABLE IF NOT EXISTS `studio_projects` (
  `id` varchar(64) NOT NULL,
  `token` varchar(96) NOT NULL,
  `created_at` varchar(32) NOT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `studio_projects_token` (`token`),
  KEY `studio_projects_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_activity` (
  `id` varchar(64) NOT NULL,
  `at` varchar(32) NOT NULL,
  `project_id` varchar(64) DEFAULT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `studio_activity_at` (`at`),
  KEY `studio_activity_project` (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_outbox` (
  `id` varchar(64) NOT NULL,
  `at` varchar(32) NOT NULL,
  `project_id` varchar(64) DEFAULT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `studio_outbox_at` (`at`),
  KEY `studio_outbox_project` (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_settings` (
  `id` varchar(32) NOT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_numbers` (
  `year` int NOT NULL,
  `n` int NOT NULL,
  PRIMARY KEY (`year`,`n`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_seq` (
  `series` varchar(40) NOT NULL,
  `period` varchar(16) NOT NULL,
  `n` int NOT NULL,
  `at` varchar(32) NOT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`series`,`period`,`n`),
  KEY `studio_seq_at` (`at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_design` (
  `project_id` varchar(64) NOT NULL,
  `updated_at` varchar(32) NOT NULL,
  `data` longtext NOT NULL,
  PRIMARY KEY (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
