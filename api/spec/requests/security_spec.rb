require "rails_helper"

RSpec.describe "Security", type: :request do
  let(:user_id) { SecureRandom.uuid }
  let(:headers) { auth_headers(user_id) }

  def supabase_token(claims)
    payload = { sub: user_id, exp: 1.hour.from_now.to_i, iss: "#{ENV['SUPABASE_URL']}/auth/v1", aud: "authenticated" }.merge(claims)
    JWT.encode(payload, AuthHelpers::TEST_JWK.keypair, "RS256", { kid: AuthHelpers::TEST_JWK.kid })
  end

  def tags_with(token)
    get "/api/v1/tags", headers: { "Authorization" => "Bearer #{token}" }
    response.status
  end

  describe "sign-in tokens" do
    it "accepts a Supabase token from this project" do
      expect(tags_with(supabase_token({}))).to eq(200)
    end

    it "rejects a token from another issuer" do
      expect(tags_with(supabase_token(iss: "https://other.supabase.co/auth/v1"))).to eq(401)
    end

    it "rejects a token meant for another audience" do
      expect(tags_with(supabase_token(aud: "anon"))).to eq(401)
    end

    it "rejects app tokens when there is no signing key" do
      original = ENV["SECRET_KEY_BASE"]
      ENV["SECRET_KEY_BASE"] = ""
      token = JWT.encode({ sub: "github:1", exp: 1.hour.from_now.to_i }, "x", "HS256")
      head, body, = token.split(".")
      signature = Base64.urlsafe_encode64(OpenSSL::HMAC.digest("sha256", "", "#{head}.#{body}"), padding: false)
      expect(tags_with("#{head}.#{body}.#{signature}")).to eq(401)
    ensure
      ENV["SECRET_KEY_BASE"] = original
    end

    it "issues GitHub app tokens that last seven days" do
      stub_request(:post, "https://github.com/login/oauth/access_token")
        .to_return(body: { access_token: "t" }.to_json)
      stub_request(:get, "https://api.github.com/user").to_return(body: { id: 7, login: "someone" }.to_json)
      ENV["GITHUB_CLIENT_ID"] ||= "test-client"
      get "/api/v1/auth/github"

      post "/api/v1/auth/github/callback", params: { code: "abc", state: response.parsed_body["state"] }, as: :json

      claims = JWT.decode(response.parsed_body["app_token"], nil, false).first
      expect(claims["exp"] - claims["iat"]).to eq(7.days.to_i)
    end
  end

  describe "stored links" do
    it "refuses a new clip whose link is not http or https" do
      clip = build(:clip, url: "javascript:alert(1)")
      expect(clip).not_to be_valid
      expect(clip.errors[:url]).to include("must be an http or https address")
    end

    it "refuses a thumbnail that is not http or https" do
      expect(build(:clip, thumbnail_url: "data:text/html,x")).not_to be_valid
    end
  end

  describe "size limits" do
    it "rejects a very long lesson with a clear error instead of crashing" do
      clip = create(:clip, user_id: user_id)
      patch "/api/v1/clips/#{clip.id}", params: { lesson: "x" * 20_001 }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body["error"]).to match(/Lesson is too long/)
    end

    it "rejects an unknown status with a clear error" do
      clip = create(:clip, user_id: user_id)
      patch "/api/v1/clips/#{clip.id}", params: { status: "nope" }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it "does not import an oversized script" do
      post "/api/v1/clips/import", headers: headers, as: :json,
           params: { clips: [{ url: "https://example.com/a", transcript: "x" * 100_001 }] }
      expect(response.parsed_body["failed"][0]["reason"]).to match(/Transcript is too long/)
    end
  end

  describe "rate limits" do
    around do |example|
      store = Rack::Attack.cache.store
      Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new
      @limited = true
      example.run
    ensure
      Rack::Attack.cache.store = store
    end

    before { Rack::Attack.enabled = true if @limited }

    %w[import bulk].each do |action|
      it "allows ten #{action} requests a minute from one address" do
        statuses = Array.new(11) do
          post "/api/v1/clips/#{action}", params: {}, headers: headers, as: :json
          response.status
        end
        expect(statuses.first(10)).to all(eq(200))
        expect(statuses.last).to eq(429)
      end
    end
  end

  describe "bulk saving" do
    it "fetches at most five links at a time" do
      running = 0
      most = 0
      lock = Mutex.new
      allow(VideoMetadataService).to receive(:fetch) do
        lock.synchronize { running += 1; most = [most, running].max }
        sleep 0.05
        lock.synchronize { running -= 1 }
        { platform: "other" }
      end

      post "/api/v1/clips/bulk", params: { urls: Array.new(12) { |i| "https://example.com/#{i}" } }, headers: headers, as: :json

      expect(response.parsed_body["saved"].length).to eq(12)
      expect(most).to be <= 5
    end
  end

  describe "fetching links" do
    ["http://100.64.0.1/", "http://[fe80::1]/", "http://[::ffff:127.0.0.1]/", "http://224.0.0.1/", "http://[::]/"].each do |url|
      it "refuses the internal address #{url}" do
        expect { VideoMetadataService.fetch(url) }.to raise_error(ArgumentError, /not allowed/)
      end
    end

    it "refuses a hostname that points at an internal address" do
      allow(Resolv).to receive(:getaddresses).with("internal.example").and_return(["10.0.0.5"])
      expect { VideoMetadataService.fetch("http://internal.example/") }.to raise_error(ArgumentError, /not allowed/)
    end

    it "gives every outside request a time limit" do
      allow(Resolv).to receive(:getaddresses).and_return(["93.184.216.34"])
      allow(HTTParty).to receive(:get).and_return(double(success?: false, redirection?: false, parsed_response: {}))

      VideoMetadataService.fetch("https://www.tiktok.com/@a/video/1")
      VideoMetadataService.fetch("https://youtu.be/abcdefghijk")

      expect(HTTParty).to have_received(:get).twice
      expect(HTTParty).to have_received(:get).with(anything, hash_including(timeout: 5)).twice
    end
  end

  describe "database" do
    it "has row-level security on every app table" do
      rows = ActiveRecord::Base.connection.select_rows(<<~SQL)
        select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
      SQL
      expect(rows.flatten).to be_empty
    end
  end
end
