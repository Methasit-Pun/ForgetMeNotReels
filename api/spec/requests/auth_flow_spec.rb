require "rails_helper"

# End-to-end auth flow: registers a real Supabase account, logs in to get a
# genuine JWT, then exercises the Rails API with that token.
#
# === Running this suite ===
# Requires one of the following in your environment / .env:
#
#   Option A (recommended) — Service-role key lets us create a pre-confirmed
#   user without touching the email send rate-limit:
#     SUPABASE_SERVICE_ROLE_KEY=<your service_role JWT from Project Settings → API>
#
#   Option B — Provide an already-confirmed test account:
#     E2E_TEST_EMAIL=you@example.com
#     E2E_TEST_PASSWORD=YourPassword123!
#
# Without either option the suite is automatically skipped.

SUPABASE_URL  = ENV.fetch("VITE_SUPABASE_URL", "").freeze
SUPABASE_ANON = ENV.fetch("SUPABASE_ANON_KEY", "").freeze

module SupabaseAuthHelper
  # Create a pre-confirmed user via the Admin API (needs service_role key).
  def self.admin_create_user(email, password, service_key)
    HTTParty.post(
      "#{SUPABASE_URL}/auth/v1/admin/users",
      headers: {
        "apikey"        => service_key,
        "Authorization" => "Bearer #{service_key}",
        "Content-Type"  => "application/json"
      },
      body: { email: email, password: password, email_confirm: true }.to_json
    )
  end

  def self.admin_delete_user(user_id, service_key)
    HTTParty.delete(
      "#{SUPABASE_URL}/auth/v1/admin/users/#{user_id}",
      headers: {
        "apikey"        => service_key,
        "Authorization" => "Bearer #{service_key}"
      }
    )
  end

  def self.login(email, password)
    HTTParty.post(
      "#{SUPABASE_URL}/auth/v1/token?grant_type=password",
      headers: {
        "apikey"       => SUPABASE_ANON,
        "Content-Type" => "application/json"
      },
      body: { email: email, password: password }.to_json
    )
  end
end

RSpec.describe "Auth flow (end-to-end)", type: :request do
  SERVICE_KEY  = ENV["SUPABASE_SERVICE_ROLE_KEY"]
  E2E_EMAIL    = ENV["E2E_TEST_EMAIL"]
  E2E_PASSWORD = ENV["E2E_TEST_PASSWORD"]

  SKIP_REASON = <<~MSG.strip
    Skipped: no Supabase credentials for e2e auth tests.
    Add one of the following to api/.env:
      SUPABASE_SERVICE_ROLE_KEY=<service_role key from Project Settings → API>
    or:
      E2E_TEST_EMAIL=<existing confirmed user email>
      E2E_TEST_PASSWORD=<password>
  MSG

  before(:all) do
    WebMock.allow_net_connect!

    if SERVICE_KEY.present?
      # --- Option A: create a fresh confirmed user via Admin API ---
      @managed_user   = true
      @test_email     = "rspec_e2e_#{SecureRandom.hex(6)}@testmail.com"
      @test_password  = "RspecE2E#{SecureRandom.hex(8)}!"

      create_res = SupabaseAuthHelper.admin_create_user(@test_email, @test_password, SERVICE_KEY)
      raise "Admin user creation failed (#{create_res.code}): #{create_res.body}" unless create_res.code == 200

      @supabase_user_id = create_res.parsed_response["id"]

      login_res = SupabaseAuthHelper.login(@test_email, @test_password)
      raise "Login failed (#{login_res.code}): #{login_res.body}" unless login_res.code == 200

      @access_token = login_res.parsed_response["access_token"]

    elsif E2E_EMAIL.present? && E2E_PASSWORD.present?
      # --- Option B: use a pre-existing confirmed account ---
      @managed_user  = false
      @test_email    = E2E_EMAIL
      @test_password = E2E_PASSWORD

      login_res = SupabaseAuthHelper.login(@test_email, @test_password)
      raise "Login failed (#{login_res.code}): #{login_res.body}" unless login_res.code == 200

      @access_token     = login_res.parsed_response["access_token"]
      @supabase_user_id = login_res.parsed_response.dig("user", "id")

    else
      @skip_all = true
    end
  end

  after(:all) do
    WebMock.disable_net_connect!(allow_localhost: true)
    if @managed_user && SERVICE_KEY.present? && @supabase_user_id.present?
      SupabaseAuthHelper.admin_delete_user(@supabase_user_id, SERVICE_KEY)
    end
  end

  # ── Signup / login checks ──────────────────────────────────────────────────

  describe "account creation and login" do
    it "obtains a valid access token" do
      skip SKIP_REASON if @skip_all
      expect(@access_token).to be_present
    end

    it "access token decodes to the correct user id" do
      skip SKIP_REASON if @skip_all
      payload = JWT.decode(
        @access_token,
        ENV["SUPABASE_JWT_SECRET"],
        true,
        { algorithm: "HS256" }
      ).first
      expect(payload["sub"]).to eq(@supabase_user_id)
    end
  end

  # ── Rails API access with the real JWT ────────────────────────────────────

  describe "Rails API with a real Supabase JWT" do
    let(:bearer_headers) { { "Authorization" => "Bearer #{@access_token}" } }

    before { skip SKIP_REASON if @skip_all }

    it "returns 200 and saves a Facebook reel via bulk import" do
      post "/api/v1/clips/bulk",
           params:  { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: bearer_headers,
           as:      :json

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(1)
      expect(json["failed"]).to be_empty
      expect(json["saved"][0]["platform"]).to eq("facebook")
      expect(json["saved"][0]["url"]).to eq("https://www.facebook.com/reel/1813751402510085")
    end

    it "returns 200 and saves an Instagram reel via bulk import" do
      post "/api/v1/clips/bulk",
           params:  { urls: ["https://www.instagram.com/reel/DTiyexWAMpY/?hl=th"] },
           headers: bearer_headers,
           as:      :json

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(1)
      expect(json["saved"][0]["platform"]).to eq("instagram")
    end

    it "scopes saved clips to the authenticated test user" do
      post "/api/v1/clips/bulk",
           params:  { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: bearer_headers,
           as:      :json

      clip = Clip.find_by(url: "https://www.facebook.com/reel/1813751402510085",
                          user_id: @supabase_user_id)
      expect(clip).to be_present
      expect(clip.user_id).to eq(@supabase_user_id)
    end

    it "returns 401 when no token is provided" do
      get "/api/v1/clips"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 401 when a tampered token is used" do
      tampered = @access_token.sub(/.$/, "X")
      get "/api/v1/clips", headers: { "Authorization" => "Bearer #{tampered}" }
      expect(response).to have_http_status(:unauthorized)
    end

    it "lists only the test user's clips after import" do
      post "/api/v1/clips/bulk",
           params:  { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: bearer_headers,
           as:      :json

      get "/api/v1/clips", headers: bearer_headers
      json = JSON.parse(response.body)
      expect(json).not_to be_empty
      clip_ids = json.map { |c| c["id"] }
      expect(Clip.where(id: clip_ids).pluck(:user_id).uniq).to eq([@supabase_user_id])
    end
  end
end
