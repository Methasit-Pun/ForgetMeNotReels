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

store = Rack::Attack.cache.store
abort "rate limiter store is #{store.class}" unless store.class.name.include?("MemoryStore")
puts "smoke boot ok"
