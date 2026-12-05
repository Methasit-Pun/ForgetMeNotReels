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

  # Bulk import: 10 requests per IP per minute
  throttle("clips/bulk/ip", limit: 10, period: 60) do |req|
    req.ip if req.path.end_with?("/bulk") && req.post?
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
