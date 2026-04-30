require "rails_helper"

RSpec.describe VideoMetadataService do
  describe ".detect_platform" do
    it "detects youtube.com URLs" do
      expect(described_class.detect_platform("https://www.youtube.com/watch?v=abc")).to eq("youtube")
    end

    it "detects youtu.be URLs" do
      expect(described_class.detect_platform("https://youtu.be/abc123")).to eq("youtube")
    end

    it "detects instagram URLs" do
      expect(described_class.detect_platform("https://www.instagram.com/reel/abc/")).to eq("instagram")
    end

    it "detects facebook URLs" do
      expect(described_class.detect_platform("https://www.facebook.com/watch?v=123")).to eq("facebook")
    end

    it "returns other for unknown URLs" do
      expect(described_class.detect_platform("https://tiktok.com/video/123")).to eq("other")
    end
  end

  describe ".fetch" do
    before { stub_request(:any, /googleapis|instagram\.com|facebook\.com/).to_return(status: 404) }

    it "returns platform and empty metadata for unknown URLs" do
      result = described_class.fetch("https://tiktok.com/video/123")
      expect(result[:platform]).to eq("other")
      expect(result[:title]).to be_nil
    end

    it "fetches YouTube metadata when API responds" do
      stub_request(:get, /googleapis\.com\/youtube/)
        .to_return(
          status: 200,
          body: {
            items: [{
              snippet: {
                title: "Test Video",
                thumbnails: { medium: { url: "https://img.youtube.com/thumb.jpg" } }
              }
            }]
          }.to_json,
          headers: { "Content-Type" => "application/json" }
        )
      result = described_class.fetch("https://youtu.be/abc123xx")
      expect(result[:title]).to eq("Test Video")
      expect(result[:thumbnail_url]).to eq("https://img.youtube.com/thumb.jpg")
      expect(result[:platform]).to eq("youtube")
    end

    it "returns platform with nil metadata when YouTube API fails" do
      stub_request(:get, /googleapis\.com\/youtube/).to_return(status: 500)
      result = described_class.fetch("https://youtu.be/abc123xx")
      expect(result[:platform]).to eq("youtube")
      expect(result[:title]).to be_nil
    end

    it "fetches Instagram metadata via oEmbed" do
      stub_request(:get, /api\.instagram\.com\/oembed/)
        .to_return(
          status: 200,
          body: { title: "My Reel", thumbnail_url: "https://cdn.ig.com/thumb.jpg" }.to_json,
          headers: { "Content-Type" => "application/json" }
        )
      result = described_class.fetch("https://www.instagram.com/reel/abc/")
      expect(result[:title]).to eq("My Reel")
      expect(result[:thumbnail_url]).to eq("https://cdn.ig.com/thumb.jpg")
      expect(result[:platform]).to eq("instagram")
    end
  end
end
