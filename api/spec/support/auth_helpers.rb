module AuthHelpers
  # A stable RSA keypair used to sign test tokens the same way Supabase
  # signs real user JWTs (RS256, verified via JWKS in ApplicationController).
  TEST_JWK = JWT::JWK.new(OpenSSL::PKey::RSA.generate(2048), { use: "sig", alg: "RS256" })

  def self.included(base)
    base.before do
      stub_request(:get, %r{/auth/v1/\.well-known/jwks\.json\z})
        .to_return(
          status: 200,
          body: { keys: [AuthHelpers::TEST_JWK.export] }.to_json,
          headers: { "Content-Type" => "application/json" }
        )
    end
  end

  def generate_token(user_id)
    # The same issuer and audience a real Supabase sign-in carries.
    payload = { sub: user_id, exp: 1.hour.from_now.to_i, iss: "#{ENV['SUPABASE_URL']}/auth/v1", aud: "authenticated" }
    JWT.encode(payload, AuthHelpers::TEST_JWK.keypair, "RS256", { kid: AuthHelpers::TEST_JWK.kid })
  end

  def auth_headers(user_id)
    { "Authorization" => "Bearer #{generate_token(user_id)}" }
  end
end
