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
