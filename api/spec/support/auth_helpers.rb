module AuthHelpers
  def generate_token(user_id)
    payload = { sub: user_id, exp: 1.hour.from_now.to_i }
    JWT.encode(payload, ENV["SUPABASE_JWT_SECRET"], "HS256")
  end

  def auth_headers(user_id)
    { "Authorization" => "Bearer #{generate_token(user_id)}" }
  end
end
