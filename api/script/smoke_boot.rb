require "rack"
require "rack/mock"

# Boots the app the way Vercel does (through config.ru) and checks one request.
app = Rack::Builder.parse_file(File.expand_path("../config.ru", __dir__))
status = Rack::MockRequest.new(app).get("https://example.org/api/v1/clips").status
abort "expected 401, got #{status}" unless status == 401

store = Rack::Attack.cache.store
abort "rate limiter store is #{store.class}" unless store.class.name.include?("MemoryStore")
puts "smoke boot ok"
