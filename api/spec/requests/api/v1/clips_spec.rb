require "rails_helper"

RSpec.describe "Api::V1::Clips", type: :request do
  let(:user_id)       { SecureRandom.uuid }
  let(:other_user_id) { SecureRandom.uuid }
  let(:headers)       { auth_headers(user_id) }

  before do
    allow(VideoMetadataService).to receive(:fetch).and_return(
      { platform: "youtube", title: "My Video", thumbnail_url: "https://img.jpg" }
    )
  end

  describe "POST /api/v1/clips/bulk" do
    it "returns 401 without token" do
      post "/api/v1/clips/bulk", params: { urls: [] }
      expect(response).to have_http_status(:unauthorized)
    end

    it "saves URLs and returns saved array" do
      post "/api/v1/clips/bulk",
           params: { urls: ["https://youtu.be/abc"] },
           headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(1)
      expect(json["failed"]).to be_empty
    end

    it "scopes clips to the authenticated user" do
      post "/api/v1/clips/bulk",
           params: { urls: ["https://youtu.be/abc"] },
           headers: headers, as: :json
      expect(Clip.last.user_id).to eq(user_id)
    end

    it "returns existing clip instead of duplicating" do
      create(:clip, user_id: user_id, url: "https://youtu.be/abc")
      post "/api/v1/clips/bulk",
           params: { urls: ["https://youtu.be/abc"] },
           headers: headers, as: :json
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(1)
      expect(Clip.where(user_id: user_id).count).to eq(1)
    end

    it "returns partial results when metadata fetch raises" do
      allow(VideoMetadataService).to receive(:fetch).and_raise(StandardError, "network error")
      post "/api/v1/clips/bulk",
           params: { urls: ["https://youtu.be/fail"] },
           headers: headers, as: :json
      json = JSON.parse(response.body)
      expect(json["failed"].length).to eq(1)
      expect(json["failed"][0]["url"]).to eq("https://youtu.be/fail")
    end
  end

  describe "GET /api/v1/clips" do
    it "returns only the current user clips" do
      create(:clip, user_id: user_id)
      create(:clip, user_id: other_user_id)
      get "/api/v1/clips", headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
    end

    it "filters by platform" do
      create(:clip, user_id: user_id, platform: "youtube")
      create(:clip, user_id: user_id, platform: "instagram", url: "https://instagram.com/reel/1")
      get "/api/v1/clips", params: { platform: "youtube" }, headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
      expect(json[0]["platform"]).to eq("youtube")
    end

    it "filters by search query on title" do
      create(:clip, user_id: user_id, title: "Focus Deep Work")
      create(:clip, user_id: user_id, title: "Morning Routine", url: "https://youtu.be/xyz")
      get "/api/v1/clips", params: { q: "focus" }, headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
    end
  end

  describe "PATCH /api/v1/clips/:id" do
    let(:clip) { create(:clip, user_id: user_id) }

    it "updates lesson and next_action" do
      patch "/api/v1/clips/#{clip.id}",
            params: { lesson: "I learned this", next_action: "Do that" },
            headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["lesson"]).to eq("I learned this")
      expect(json["next_action"]).to eq("Do that")
    end

    it "assigns tags by name, creating them if needed" do
      patch "/api/v1/clips/#{clip.id}",
            params: { tags: ["focus", "productivity"] },
            headers: headers, as: :json
      expect(clip.reload.tags.map(&:name)).to match_array(%w[focus productivity])
    end

    it "returns 404 for another user's clip" do
      other_clip = create(:clip, user_id: other_user_id, url: "https://youtu.be/other")
      patch "/api/v1/clips/#{other_clip.id}",
            params: { lesson: "hack" },
            headers: headers, as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "DELETE /api/v1/clips/:id" do
    it "deletes the clip" do
      clip = create(:clip, user_id: user_id)
      delete "/api/v1/clips/#{clip.id}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(Clip.find_by(id: clip.id)).to be_nil
    end

    it "returns 404 for another user's clip" do
      other_clip = create(:clip, user_id: other_user_id, url: "https://youtu.be/other")
      delete "/api/v1/clips/#{other_clip.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end
  end
end
