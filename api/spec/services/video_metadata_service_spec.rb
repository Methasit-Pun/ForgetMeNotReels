require "rails_helper"

RSpec.describe VideoMetadataService do
  describe ".detect_platform" do
    def host_of(url)
      URI.parse(url).host
    end

    it "detects youtube.com URLs" do
      expect(described_class.detect_platform(host_of("https://www.youtube.com/watch?v=abc"))).to eq("youtube")
    end

    it "detects youtu.be URLs" do
      expect(described_class.detect_platform(host_of("https://youtu.be/abc123"))).to eq("youtube")
    end

    it "detects tiktok URLs" do
      expect(described_class.detect_platform(host_of("https://www.tiktok.com/@user/video/123"))).to eq("tiktok")
    end

    it "detects instagram URLs" do
      expect(described_class.detect_platform(host_of("https://www.instagram.com/reel/DTiyexWAMpY/?hl=th"))).to eq("instagram")
    end

    it "detects facebook URLs" do
      expect(described_class.detect_platform(host_of("https://www.facebook.com/reel/1813751402510085"))).to eq("facebook")
    end

    it "returns other for unknown URLs" do
      expect(described_class.detect_platform(host_of("https://vimeo.com/video/123"))).to eq("other")
    end
  end

  describe ".fetch" do
    before { stub_request(:any, /googleapis|tiktok\.com/).to_return(status: 404) }

    it "returns platform and empty metadata for unknown URLs" do
      result = described_class.fetch("https://vimeo.com/video/123")
      expect(result[:platform]).to eq("other")
      expect(result[:title]).to be_nil
    end

    # dQw4w9WgXcZ is a valid 11-character YouTube video ID
    it "fetches YouTube title from API and constructs hqdefault thumbnail URL" do
      stub_request(:get, /googleapis\.com\/youtube/)
        .to_return(
          status: 200,
          body: {
            items: [{
              snippet: { title: "Test Video" }
            }]
          }.to_json,
          headers: { "Content-Type" => "application/json" }
        )
      result = described_class.fetch("https://youtu.be/dQw4w9WgXcZ")
      expect(result[:title]).to eq("Test Video")
      expect(result[:thumbnail_url]).to eq("https://img.youtube.com/vi/dQw4w9WgXcZ/hqdefault.jpg")
      expect(result[:platform]).to eq("youtube")
    end

    it "still returns hqdefault thumbnail when YouTube API returns 500" do
      stub_request(:get, /googleapis\.com\/youtube/).to_return(status: 500)
      result = described_class.fetch("https://youtu.be/dQw4w9WgXcZ")
      expect(result[:platform]).to eq("youtube")
      expect(result[:thumbnail_url]).to eq("https://img.youtube.com/vi/dQw4w9WgXcZ/hqdefault.jpg")
      expect(result[:title]).to be_nil
    end

    it "returns platform with nil metadata when YouTube URL has no recognisable video ID" do
      result = described_class.fetch("https://www.youtube.com/channel/UCxyz")
      expect(result[:platform]).to eq("youtube")
      expect(result[:title]).to be_nil
      expect(result[:thumbnail_url]).to be_nil
    end

    it "fetches TikTok metadata via oEmbed" do
      stub_request(:get, /tiktok\.com\/oembed/)
        .to_return(
          status: 200,
          body: { title: "My TikTok", thumbnail_url: "https://cdn.tiktok.com/thumb.jpg" }.to_json,
          headers: { "Content-Type" => "application/json" }
        )
      result = described_class.fetch("https://www.tiktok.com/@user/video/7123456789")
      expect(result[:title]).to eq("My TikTok")
      expect(result[:thumbnail_url]).to eq("https://cdn.tiktok.com/thumb.jpg")
      expect(result[:platform]).to eq("tiktok")
    end

    context "Instagram" do
      let(:ig_url) { "https://www.instagram.com/reel/DTiyexWAMpY/?hl=th" }

      it "fetches metadata via Graph API oEmbed when FACEBOOK_ACCESS_TOKEN is set" do
        stub_const("ENV", ENV.to_h.merge("FACEBOOK_ACCESS_TOKEN" => "test_token"))
        stub_request(:get, /graph\.facebook\.com.*instagram_oembed/)
          .to_return(
            status: 200,
            body: { title: "My Reel", thumbnail_url: "https://cdn.ig.com/thumb.jpg" }.to_json,
            headers: { "Content-Type" => "application/json" }
          )
        result = described_class.fetch(ig_url)
        expect(result[:title]).to eq("My Reel")
        expect(result[:thumbnail_url]).to eq("https://cdn.ig.com/thumb.jpg")
        expect(result[:platform]).to eq("instagram")
      end

      it "falls back to og:image scraping when no token is set" do
        stub_const("ENV", ENV.to_h.except("FACEBOOK_ACCESS_TOKEN"))
        html = '<meta property="og:image" content="https://cdn.ig.com/og.jpg" />'
        stub_request(:get, ig_url).to_return(status: 200, body: html)
        result = described_class.fetch(ig_url)
        expect(result[:thumbnail_url]).to eq("https://cdn.ig.com/og.jpg")
        expect(result[:platform]).to eq("instagram")
      end

      it "returns empty thumbnail when token is set but Graph API returns non-200 and og:image is absent" do
        stub_const("ENV", ENV.to_h.merge("FACEBOOK_ACCESS_TOKEN" => "bad_token"))
        stub_request(:get, /graph\.facebook\.com.*instagram_oembed/).to_return(status: 401)
        stub_request(:get, ig_url).to_return(status: 200, body: "<html></html>")
        result = described_class.fetch(ig_url)
        expect(result[:platform]).to eq("instagram")
        expect(result[:thumbnail_url]).to be_nil
      end
    end

    context "Facebook" do
      let(:fb_url) { "https://www.facebook.com/reel/1813751402510085" }

      it "fetches metadata via Graph API oEmbed when FACEBOOK_ACCESS_TOKEN is set" do
        stub_const("ENV", ENV.to_h.merge("FACEBOOK_ACCESS_TOKEN" => "test_token"))
        stub_request(:get, /graph\.facebook\.com.*oembed_video/)
          .to_return(
            status: 200,
            body: { title: "FB Clip", thumbnail_url: "https://cdn.fb.com/thumb.jpg" }.to_json,
            headers: { "Content-Type" => "application/json" }
          )
        result = described_class.fetch(fb_url)
        expect(result[:title]).to eq("FB Clip")
        expect(result[:thumbnail_url]).to eq("https://cdn.fb.com/thumb.jpg")
        expect(result[:platform]).to eq("facebook")
      end

      it "falls back to og:image scraping when no token is set" do
        stub_const("ENV", ENV.to_h.except("FACEBOOK_ACCESS_TOKEN"))
        html = '<meta property="og:image" content="https://cdn.fb.com/og.jpg" />'
        stub_request(:get, fb_url).to_return(status: 200, body: html)
        result = described_class.fetch(fb_url)
        expect(result[:thumbnail_url]).to eq("https://cdn.fb.com/og.jpg")
        expect(result[:platform]).to eq("facebook")
      end

      it "returns empty thumbnail when token is set but Graph API returns non-200 and og:image is absent" do
        stub_const("ENV", ENV.to_h.merge("FACEBOOK_ACCESS_TOKEN" => "bad_token"))
        stub_request(:get, /graph\.facebook\.com.*oembed_video/).to_return(status: 401)
        stub_request(:get, fb_url).to_return(status: 200, body: "<html></html>")
        result = described_class.fetch(fb_url)
        expect(result[:platform]).to eq("facebook")
        expect(result[:thumbnail_url]).to be_nil
      end
    end
  end
end
