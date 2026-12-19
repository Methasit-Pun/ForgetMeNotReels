require "rails_helper"
require "stringio"

RSpec.describe SupabaseStorageService do
  Upload = Struct.new(:content_type, :body) do
    def size
      body.bytesize
    end

    def read(length = nil)
      @io ||= StringIO.new(body)
      @io.read(length)
    end

    def rewind
      @io.rewind
    end
  end

  around do |example|
    old_url = ENV["SUPABASE_URL"]
    old_key = ENV["SUPABASE_SERVICE_ROLE_KEY"]
    old_bucket = ENV["SUPABASE_STORAGE_BUCKET"]
    ENV["SUPABASE_URL"] = "https://project.supabase.co"
    ENV["SUPABASE_SERVICE_ROLE_KEY"] = "service-secret"
    ENV.delete("SUPABASE_STORAGE_BUCKET")
    example.run
  ensure
    ENV["SUPABASE_URL"] = old_url
    ENV["SUPABASE_SERVICE_ROLE_KEY"] = old_key
    ENV["SUPABASE_STORAGE_BUCKET"] = old_bucket
  end

  let(:jpeg) { Upload.new("image/jpeg", "\xFF\xD8\xFFimage-data".b) }

  it "uploads a validated image and returns its public URL" do
    stub_request(:get, "https://project.supabase.co/storage/v1/bucket/clip-covers")
      .with(headers: { "Authorization" => "Bearer service-secret", "Apikey" => "service-secret" })
      .to_return(status: 200, body: { public: true }.to_json)
    upload = stub_request(:post, %r{project\.supabase\.co/storage/v1/object/clip-covers/.+/clip-id/cover})
      .with(headers: { "Content-Type" => "image/jpeg", "X-Upsert" => "true" }, body: jpeg.body)
      .to_return(status: 200, body: "{}")

    url = described_class.upload_thumbnail(jpeg, user_id: "user@example.com", clip_id: "clip-id")

    expect(upload).to have_been_requested.once
    expect(url).to match(%r{\Ahttps://project\.supabase\.co/storage/v1/object/public/clip-covers/[a-f0-9]{64}/clip-id/cover\?v=\d+\z})
    expect(url).not_to include("user@example.com")
  end

  it "creates a public bucket when it does not exist" do
    stub_request(:get, "https://project.supabase.co/storage/v1/bucket/clip-covers")
      .to_return(status: 404, body: { message: "Not found" }.to_json)
    bucket = stub_request(:post, "https://project.supabase.co/storage/v1/bucket")
      .with(body: hash_including("id" => "clip-covers", "public" => true))
      .to_return(status: 200, body: "{}")
    stub_request(:post, %r{project\.supabase\.co/storage/v1/object/clip-covers/})
      .to_return(status: 200, body: "{}")

    described_class.upload_thumbnail(jpeg, user_id: "user-id", clip_id: "clip-id")

    expect(bucket).to have_been_requested.once
  end

  it "rejects a file whose contents do not match its declared type" do
    upload = Upload.new("image/jpeg", "not an image")

    expect {
      described_class.upload_thumbnail(upload, user_id: "user-id", clip_id: "clip-id")
    }.to raise_error(described_class::InvalidUploadError, /contents do not match/)
  end

  it "rejects files larger than 4 MB before contacting storage" do
    upload = Upload.new("image/png", "x" * (4.megabytes + 1))

    expect {
      described_class.upload_thumbnail(upload, user_id: "user-id", clip_id: "clip-id")
    }.to raise_error(described_class::InvalidUploadError, /4 MB or smaller/)
    expect(WebMock).not_to have_requested(:any, /supabase/)
  end
end
