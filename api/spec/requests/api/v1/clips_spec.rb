require "rails_helper"

RSpec.describe "Api::V1::Clips", type: :request do
  let(:user_id)       { SecureRandom.uuid }
  let(:other_user_id) { SecureRandom.uuid }
  let(:headers)       { auth_headers(user_id) }

  before do
    allow(VideoMetadataService).to receive(:fetch) do |url|
      platform = VideoMetadataService.detect_platform(URI.parse(url).host)
      { platform: platform, title: "Stubbed Video", thumbnail_url: "https://img.example.com/thumb.jpg" }
    end
  end

  describe "POST /api/v1/clips/bulk" do
    it "returns 401 without token" do
      post "/api/v1/clips/bulk", params: { urls: [] }
      expect(response).to have_http_status(:unauthorized)
    end

    it "saves URLs and returns saved array" do
      post "/api/v1/clips/bulk",
           params: { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(1)
      expect(json["failed"]).to be_empty
    end

    it "scopes clips to the authenticated user" do
      post "/api/v1/clips/bulk",
           params: { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: headers, as: :json
      expect(Clip.last.user_id).to eq(user_id)
    end

    it "returns existing clip instead of duplicating" do
      create(:clip, user_id: user_id, url: "https://www.facebook.com/reel/1813751402510085", platform: "facebook")
      post "/api/v1/clips/bulk",
           params: { urls: ["https://www.facebook.com/reel/1813751402510085"] },
           headers: headers, as: :json
      json = JSON.parse(response.body)
      expect(json["duplicates"].length).to eq(1)
      expect(Clip.where(user_id: user_id).count).to eq(1)
    end

    it "saves multiple URLs including Instagram and Facebook reels" do
      post "/api/v1/clips/bulk",
           params: { urls: [
             "https://www.facebook.com/reel/1813751402510085",
             "https://www.instagram.com/reel/DTiyexWAMpY/?hl=th"
           ] },
           headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json["saved"].length).to eq(2)
      expect(json["failed"]).to be_empty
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
      expect(json["clips"].length).to eq(1)
    end

    it "filters by platform" do
      create(:clip, user_id: user_id, platform: "youtube")
      create(:clip, user_id: user_id, platform: "instagram",
             url: "https://www.instagram.com/reel/DTiyexWAMpY/?hl=th")
      get "/api/v1/clips", params: { platform: "youtube" }, headers: headers
      json = JSON.parse(response.body)
      expect(json["clips"].length).to eq(1)
      expect(json["clips"][0]["platform"]).to eq("youtube")
    end

    it "filters by search query on title" do
      create(:clip, user_id: user_id, title: "Focus Deep Work")
      create(:clip, user_id: user_id, title: "Morning Routine", url: "https://youtu.be/xyz")
      get "/api/v1/clips", params: { q: "focus" }, headers: headers
      json = JSON.parse(response.body)
      expect(json["clips"].length).to eq(1)
    end

    it "filters by tag name" do
      tagged_clip = create(:clip, user_id: user_id, url: "https://youtu.be/tagged01")
      create(:clip, user_id: user_id, url: "https://youtu.be/untagd01")
      tag = create(:tag, user_id: user_id, name: "productivity")
      tagged_clip.tags << tag
      get "/api/v1/clips", params: { tag: "productivity" }, headers: headers
      json = JSON.parse(response.body)
      expect(json["clips"].length).to eq(1)
      expect(json["clips"][0]["id"]).to eq(tagged_clip.id)
    end
  end

  describe "GET /api/v1/clips/:id" do
    let(:clip) { create(:clip, user_id: user_id) }

    it "returns the clip with full JSON structure" do
      get "/api/v1/clips/#{clip.id}", headers: headers
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json.keys).to match_array(
        %w[id url platform title thumbnail_url lesson next_action ai_summary transcript category creator status queued tags created_at updated_at]
      )
      expect(json["id"]).to eq(clip.id)
      expect(json["url"]).to eq(clip.url)
    end

    it "includes associated tag names" do
      tag = create(:tag, user_id: user_id, name: "deep-work")
      clip.tags << tag
      get "/api/v1/clips/#{clip.id}", headers: headers
      json = JSON.parse(response.body)
      expect(json["tags"]).to include("deep-work")
    end

    it "returns 404 for another user's clip" do
      other_clip = create(:clip, user_id: other_user_id, url: "https://youtu.be/private01")
      get "/api/v1/clips/#{other_clip.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end

    it "returns 401 without a token" do
      get "/api/v1/clips/#{clip.id}"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 404 for a non-existent id" do
      get "/api/v1/clips/#{SecureRandom.uuid}", headers: headers
      expect(response).to have_http_status(:not_found)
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

  describe "POST /api/v1/clips/:id/thumbnail" do
    let(:clip) { create(:clip, user_id: user_id) }

    it "uploads a cover and saves its permanent URL on the clip" do
      url = "https://project.supabase.co/storage/v1/object/public/clip-covers/path/cover?v=1"
      expect(SupabaseStorageService).to receive(:upload_thumbnail)
        .with("uploaded-image", user_id: user_id, clip_id: clip.id)
        .and_return(url)

      post "/api/v1/clips/#{clip.id}/thumbnail",
           params: { thumbnail: "uploaded-image" }, headers: headers

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)["thumbnail_url"]).to eq(url)
      expect(clip.reload.thumbnail_url).to eq(url)
    end

    it "returns a validation error for an invalid image" do
      allow(SupabaseStorageService).to receive(:upload_thumbnail)
        .and_raise(SupabaseStorageService::InvalidUploadError, "Choose an image to upload")

      post "/api/v1/clips/#{clip.id}/thumbnail", params: {}, headers: headers

      expect(response).to have_http_status(:unprocessable_entity)
      expect(JSON.parse(response.body)["error"]).to eq("Choose an image to upload")
    end

    it "cannot upload a cover to another user's clip" do
      other_clip = create(:clip, user_id: other_user_id, url: "https://youtu.be/thumbnail-other")
      expect(SupabaseStorageService).not_to receive(:upload_thumbnail)

      post "/api/v1/clips/#{other_clip.id}/thumbnail",
           params: { thumbnail: "uploaded-image" }, headers: headers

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
