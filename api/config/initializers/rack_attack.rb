# Vercel sets X-Forwarded-For, but passes a client's Forwarded header through.
# Reading Forwarded would let each request claim a new IP.
Rack::Request.forwarded_priority = [:x_forwarded]

class Rack::Attack
  # Vercel's filesystem is read-only, so the default file cache cannot count
  # requests. Counts are kept per server instance.
  self.cache.store = ActiveSupport::Cache::MemoryStore.new if Rails.env.production?

  # GitHub OAuth callback: 20 attempts per IP per 5 minutes
  throttle("auth/github/ip", limit: 20, period: 300) do |req|
    req.ip if req.path.include?("/auth/github/callback")
  end

  # Bulk save and import: 10 requests per IP per minute each.
  # The pattern also matches "/import.json" and a trailing slash.
  %w[bulk import].each do |action|
    throttle("clips/#{action}/ip", limit: 10, period: 60) do |req|
      req.ip if req.post? && req.path.match?(%r{/clips/#{action}(\.\w+)?/*\z})
    end
  end

  # General API: 200 requests per IP per minute
  throttle("api/ip", limit: 200, period: 60) do |req|
    req.ip if req.path.start_with?("/api/")
  end

  self.throttled_responder = lambda do |_env|
    [
      429,
      { "Content-Type" => "application/json" },
      ['{"error":"Rate limit exceeded. Please try again later."}']
    ]
  end
end
