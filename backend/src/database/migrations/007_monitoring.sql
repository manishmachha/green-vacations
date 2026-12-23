-- System monitoring: one row per API request and one row per health check.
-- Timestamps are written explicitly by the app in UTC (never by a column default).

CREATE TABLE api_request_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at DATETIME NOT NULL,
  method VARCHAR(8) NOT NULL,
  area ENUM('public', 'admin') NOT NULL DEFAULT 'public',
  module VARCHAR(40) NOT NULL,
  -- Route pattern such as /bookings/:reference/cancel, so ids never fragment the statistics.
  service VARCHAR(140) NOT NULL,
  path VARCHAR(255) NOT NULL,
  status SMALLINT UNSIGNED NOT NULL,
  outcome ENUM('success', 'client_error', 'server_error') NOT NULL,
  duration_ms INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  error_code VARCHAR(60) NULL,
  error_message VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_reqlog_created (created_at),
  KEY idx_reqlog_module (module, created_at),
  KEY idx_reqlog_outcome (outcome, created_at),
  KEY idx_reqlog_service (service, method, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE system_health_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at DATETIME NOT NULL,
  database_ok TINYINT(1) NOT NULL,
  database_latency_ms INT UNSIGNED NULL,
  heap_percent TINYINT UNSIGNED NOT NULL,
  rss_mb INT UNSIGNED NOT NULL,
  event_loop_ms INT UNSIGNED NOT NULL,
  uptime_seconds INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_health_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
