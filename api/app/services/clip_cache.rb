# Caches a user's clip and tag lists. Each user has a version that changes on every write,
# so a changed library is never served from the cache, and old entries simply expire.
module ClipCache
  TTL = 600 # seconds

  def self.version(user_id)
    Rails.cache.fetch("fmnr:ver:#{user_id}") { SecureRandom.hex(4) }
  end

  def self.bump(user_id)
    Rails.cache.write("fmnr:ver:#{user_id}", SecureRandom.hex(4))
  end

  # The key also serves as the response's ETag, so a browser can skip the download.
  def self.key(user_id, scope, params)
    "fmnr:#{scope}:#{user_id}:#{version(user_id)}:#{Digest::SHA1.hexdigest(params.to_json)}"
  end

  def self.fetch(key, &block)
    Rails.cache.fetch(key, expires_in: TTL, &block)
  end
end
