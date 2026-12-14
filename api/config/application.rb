require_relative "boot"
require "rails"
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "action_controller/railtie"
require "action_dispatch/railtie"

Bundler.require(*Rails.groups)

module Api
  class Application < Rails::Application
    config.load_defaults 7.1
    config.api_only = true
    config.time_zone = "UTC"

    # One cache for every server instance when REDIS_URL is set. Redis being slow or down
    # costs a cache miss, never an error: the timeouts are short and failures are only logged.
    config.cache_store =
      if ENV["REDIS_URL"].present?
        [:redis_cache_store, {
          url: ENV["REDIS_URL"],
          expires_in: 3600,
          connect_timeout: 1, read_timeout: 0.5, write_timeout: 0.5, reconnect_attempts: 1,
          error_handler: ->(method:, returning:, exception:) {
            Rails.logger.warn("Redis cache #{method} failed: #{exception.class}")
          }
        }]
      else
        [:memory_store, { size: 32 * 1024 * 1024 }]
      end

    config.action_dispatch.default_headers = {
      "X-Frame-Options"           => "DENY",
      "X-Content-Type-Options"    => "nosniff",
      "X-XSS-Protection"          => "0",
      "Content-Security-Policy"   => "default-src 'none'",
      "Referrer-Policy"           => "strict-origin-when-cross-origin",
      "Permissions-Policy"        => "geolocation=(), camera=(), microphone=()"
    }
  end
end
