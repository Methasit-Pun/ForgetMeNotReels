require "rack"
require "rack/mock"

# Boots the app the way Vercel does (through config.ru) and checks one request.
app = Rack::Builder.parse_file(File.expand_path("../config.ru", __dir__))
status = Rack::MockRequest.new(app).get("https://example.org/api/v1/clips").status
abort "expected 401, got #{status}" unless status == 401

# Vercel's Ruby handler passes Content-Type as HTTP_CONTENT_TYPE. The JSON body
# must still be parsed: a bad state is only reported once the code was read.
body = Rack::MockRequest.new(app).post("https://example.org/api/v1/auth/github/callback",
  "HTTP_CONTENT_TYPE" => "application/json", :input => '{"code":"x","state":"bad"}').body
abort "JSON body not parsed: #{body}" unless body.include?("Invalid or expired state")

# A client can send any Forwarded header; it must not reset the rate limit.
# Vercel sets X-Forwarded-For itself. 45 requests guarantee that one 5 minute
# window gets more than the limit of 20.
statuses = (1..45).map do |i|
  Rack::MockRequest.new(app).post("https://example.org/api/v1/auth/github/callback",
    "HTTP_X_FORWARDED_FOR" => "203.0.113.7", "HTTP_FORWARDED" => "for=198.51.100.#{i}").status
end
abort "rate limit bypassed with a Forwarded header" unless statuses.include?(429)

# Logs are kept by Vercel: sign-in codes and private notes must not be in them.
sample = %w[code state transcript lesson next_action app_token].to_h { |k| [k, "private"] }
leaked = ActiveSupport::ParameterFilter.new(Rails.application.config.filter_parameters)
  .filter(sample).select { |_, v| v == "private" }.keys
abort "logged unfiltered: #{leaked.join(', ')}" unless leaked.empty?

# Production takes its settings from the environment, never from a .env file.
abort "dotenv is loaded in production" if defined?(Dotenv)

store = Rack::Attack.cache.store
abort "rate limiter store is #{store.class}" unless store.class.name.include?("MemoryStore")
puts "smoke boot ok"
