require "rails_helper"

RSpec.describe "Api::V1::Tags", type: :request do
  let(:user_id)       { SecureRandom.uuid }
  let(:other_user_id) { SecureRandom.uuid }
  let(:headers)       { auth_headers(user_id) }

  describe "GET /api/v1/tags" do
    it "returns only current user tags" do
      create(:tag, user_id: user_id, name: "focus")
      create(:tag, user_id: other_user_id, name: "other-focus")
      get "/api/v1/tags", headers: headers
      json = JSON.parse(response.body)
      expect(json.map { |t| t["name"] }).to eq(["focus"])
    end

    it "returns 401 without token" do
      get "/api/v1/tags"
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "DELETE /api/v1/tags/:id" do
    it "deletes the tag" do
      tag = create(:tag, user_id: user_id)
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(Tag.find_by(id: tag.id)).to be_nil
    end

    it "returns 404 for another user tag" do
      tag = create(:tag, user_id: other_user_id, name: "private-tag")
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end

    it "cascades deletion to clip_tags" do
      clip = create(:clip, user_id: user_id)
      tag  = create(:tag,  user_id: user_id, name: "deleteme")
      clip.tags << tag
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(ClipTag.where(tag_id: tag.id)).to be_empty
    end
  end
end
