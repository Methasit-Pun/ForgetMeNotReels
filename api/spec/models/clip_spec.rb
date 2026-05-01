require "rails_helper"

RSpec.describe Clip, type: :model do
  describe "associations" do
    it "has many clip_tags" do
      expect(described_class.reflect_on_association(:clip_tags).macro).to eq(:has_many)
    end

    it "has many tags through clip_tags" do
      expect(described_class.reflect_on_association(:tags).macro).to eq(:has_many)
    end
  end

  describe "validations" do
    it "is valid with all required attributes" do
      clip = build(:clip)
      expect(clip).to be_valid
    end

    it "is invalid without a URL" do
      clip = build(:clip, url: nil)
      expect(clip).not_to be_valid
      expect(clip.errors[:url]).to include("can't be blank")
    end

    it "is invalid without a user_id" do
      clip = build(:clip, user_id: nil)
      expect(clip).not_to be_valid
      expect(clip.errors[:user_id]).to include("can't be blank")
    end

    it "is invalid without a platform" do
      clip = build(:clip, platform: nil)
      expect(clip).not_to be_valid
      expect(clip.errors[:platform]).to be_present
    end

    it "is invalid with an unsupported platform" do
      clip = build(:clip, platform: "tiktok")
      expect(clip).not_to be_valid
      expect(clip.errors[:platform]).to be_present
    end

    it "is valid for every supported platform" do
      Clip::PLATFORMS.each do |platform|
        url  = "https://example.com/#{platform}/#{SecureRandom.hex(4)}"
        clip = build(:clip, platform: platform, url: url)
        expect(clip).to be_valid, "expected platform '#{platform}' to be valid"
      end
    end

    it "is invalid when URL is duplicated for the same user" do
      user_id = SecureRandom.uuid
      create(:clip, user_id: user_id, url: "https://youtu.be/dupevideo01")
      duplicate = build(:clip, user_id: user_id, url: "https://youtu.be/dupevideo01")
      expect(duplicate).not_to be_valid
      expect(duplicate.errors[:url]).to include("already saved")
    end

    it "allows the same URL for different users" do
      create(:clip, user_id: SecureRandom.uuid, url: "https://youtu.be/sharedvideo1")
      clip = build(:clip, user_id: SecureRandom.uuid, url: "https://youtu.be/sharedvideo1")
      expect(clip).to be_valid
    end
  end

  describe "dependent destroy" do
    it "removes associated clip_tags when the clip is destroyed" do
      clip = create(:clip)
      tag  = create(:tag, user_id: clip.user_id)
      clip.tags << tag
      expect { clip.destroy }.to change(ClipTag, :count).by(-1)
    end

    it "does not destroy tags themselves when clip is destroyed" do
      clip = create(:clip)
      tag  = create(:tag, user_id: clip.user_id)
      clip.tags << tag
      expect { clip.destroy }.not_to change(Tag, :count)
    end
  end

  describe "PLATFORMS constant" do
    it "includes youtube, instagram, facebook, and other" do
      expect(Clip::PLATFORMS).to match_array(%w[youtube instagram facebook other])
    end
  end
end
