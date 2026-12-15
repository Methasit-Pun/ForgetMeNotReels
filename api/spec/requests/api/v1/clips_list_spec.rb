require "rails_helper"

RSpec.describe "GET /api/v1/clips (list)", type: :request do
  let(:user_id) { SecureRandom.uuid }
  let(:headers) { auth_headers(user_id) }

  # Read fresh each time: a spec may make several requests.
  def json = JSON.parse(response.body)

  def get_clips(params = {}, extra_headers = {})
    get "/api/v1/clips", params: params, headers: headers.merge(extra_headers)
  end

  describe "paging" do
    before do
      25.times { |i| create(:clip, user_id: user_id, title: "Clip #{i}", created_at: i.minutes.ago) }
    end

    it "returns the newest 20 first, and says there is more" do
      get_clips
      expect(json["clips"].length).to eq(20)
      expect(json["clips"].first["title"]).to eq("Clip 0")
      expect(json["meta"]).to include("total" => 25, "page" => 1, "per_page" => 20, "pages" => 2, "has_more" => true)
    end

    it "returns the rest on page 2 without repeating any clip" do
      get_clips
      first_ids = json["clips"].map { |c| c["id"] }
      get_clips(page: 2)
      expect(json["clips"].length).to eq(5)
      expect(json["meta"]["has_more"]).to be(false)
      expect(json["clips"].map { |c| c["id"] } & first_ids).to be_empty
    end

    it "caps a page at 100" do
      get_clips(per_page: 5000)
      expect(json["meta"]["per_page"]).to eq(100)
    end
  end

  describe "payload" do
    it "leaves the script out and says whether there is one" do
      create(:clip, user_id: user_id, title: "With", transcript: "A long script " * 50)
      create(:clip, user_id: user_id, title: "Without")
      get_clips
      without, with = json["clips"].sort_by { |c| c["title"] }.reverse
      expect(with).not_to have_key("transcript")
      expect(with["has_transcript"]).to be(true)
      expect(without["has_transcript"]).to be(false)
    end

    it "includes the script when asked, for searching the whole library" do
      create(:clip, user_id: user_id, transcript: "hello script")
      get_clips(include: "transcript")
      expect(json["clips"].first["transcript"]).to eq("hello script")
    end

    it "still returns the script for a single clip" do
      clip = create(:clip, user_id: user_id, transcript: "hello script")
      get "/api/v1/clips/#{clip.id}", headers: headers
      expect(JSON.parse(response.body)["transcript"]).to eq("hello script")
    end
  end

  describe "filters" do
    it "lists a clip once however many of the requested tags it has" do
      clip = create(:clip, user_id: user_id)
      %w[a b].each { |name| clip.tags << create(:tag, user_id: user_id, name: name) }
      get_clips(tag: %w[a b])
      expect(json["clips"].length).to eq(1)
      expect(json["meta"]["total"]).to eq(1)
    end

    it "treats % and _ in a search as plain characters" do
      create(:clip, user_id: user_id, title: "100% real")
      create(:clip, user_id: user_id, title: "Anything else")
      get_clips(q: "%")
      expect(json["clips"].map { |c| c["title"] }).to eq(["100% real"])
    end

    it "combines filters" do
      create(:clip, user_id: user_id, platform: "tiktok", status: "watched", title: "match")
      create(:clip, user_id: user_id, platform: "tiktok", status: "unseen", title: "match")
      create(:clip, user_id: user_id, platform: "youtube", status: "watched", title: "match")
      get_clips(platform: "tiktok", status: "watched", q: "MATCH")
      expect(json["meta"]["total"]).to eq(1)
    end

    it "never returns another user's tags or clips" do
      other = create(:tag, user_id: SecureRandom.uuid, name: "shared-name")
      create(:clip, user_id: other.user_id).tags << other
      get_clips(tag: "shared-name")
      expect(json["clips"]).to be_empty
    end
  end

  describe "cache" do
    around do |example|
      original = Rails.cache
      Rails.cache = ActiveSupport::Cache::MemoryStore.new
      example.run
      Rails.cache = original
    end

    it "serves a repeated request without querying the clips again" do
      create(:clip, user_id: user_id)
      get_clips
      count = 0
      callback = ->(*, payload) { count += 1 if payload[:sql].match?(/FROM "clips"/) }
      ActiveSupport::Notifications.subscribed(callback, "sql.active_record") { get_clips }
      expect(count).to eq(0)
      expect(json["clips"].length).to eq(1)
    end

    it "answers 304 when the browser already has the current list" do
      create(:clip, user_id: user_id)
      get_clips
      get_clips({}, "If-None-Match" => response.headers["ETag"])
      expect(response).to have_http_status(:not_modified)
    end

    it "shows changes right after a write" do
      clip = create(:clip, user_id: user_id, title: "Before")
      get_clips
      patch "/api/v1/clips/#{clip.id}", params: { tags: ["fresh"] }, headers: headers, as: :json
      get_clips(tag: "fresh")
      expect(json["clips"].map { |c| c["title"] }).to eq(["Before"])

      delete "/api/v1/clips/#{clip.id}", headers: headers
      get_clips
      expect(json["clips"]).to be_empty
    end

    it "keeps each user's list apart" do
      create(:clip, user_id: user_id, title: "Mine")
      get_clips
      get "/api/v1/clips", headers: auth_headers(SecureRandom.uuid)
      expect(JSON.parse(response.body)["clips"]).to be_empty
    end

    it "caches the tag list and drops it when a tag is deleted" do
      tag = create(:tag, user_id: user_id, name: "x")
      get "/api/v1/tags", headers: headers
      expect(JSON.parse(response.body).map { |t| t["name"] }).to eq(["x"])
      delete "/api/v1/tags/#{tag.id}", headers: headers
      get "/api/v1/tags", headers: headers
      expect(JSON.parse(response.body)).to be_empty
    end

    it "still answers when the cache store fails" do
      create(:clip, user_id: user_id)
      allow(Rails.cache).to receive(:fetch).and_wrap_original { |_m, *_a, &blk| blk.call }
      get_clips
      expect(response).to have_http_status(:ok)
    end
  end
end
