require "active_support/core_ext/integer/time"

Rails.application.configure do
  config.enable_reloading = false
  config.eager_load = true
  config.consider_all_requests_local = false
  config.active_support.report_deprecations = false
  config.active_record.dump_schema_after_migration = false
  config.force_ssl = true
  # No writable log directory on Vercel; its runtime logs capture stdout.
  config.logger = ActiveSupport::Logger.new($stdout)
  config.log_level = :info
end
