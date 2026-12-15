require "rails_helper"

RSpec.describe "POST /api/v1/clips/import", type: :request do
  let(:user_id) { SecureRandom.uuid }
  let(:headers) { auth_headers(user_id) }
  let(:reel)    { "https://www.facebook.com/reel/1813751402510085/" }

  def import(clips)
    post "/api/v1/clips/import", params: { clips: clips }, headers: headers, as: :json
    JSON.parse(response.body)
  end

  it "returns 401 without a token" do
    post "/api/v1/clips/import", params: { clips: [] }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it "creates a clip with its notes, script and tags for the signed-in user" do
    json = import([{ url: reel, title: "Hooks", lesson: "Open strong", transcript: "สวัสดีครับ hello",
                     tags: ["Content", " content ", "ai tools"] }])

    expect(response).to have_http_status(:ok)
    expect(json).to eq("created" => 1, "updated" => 0, "failed" => [])
    clip = Clip.find_by!(user_id: user_id, url: reel)
    expect(clip).to have_attributes(platform: "facebook", title: "Hooks", lesson: "Open strong",
                                    transcript: "สวัสดีครับ hello")
    expect(clip.tags.map(&:name)).to match_array(["content", "ai tools"])
  end

  it "returns the script when the clip is read back" do
    import([{ url: reel, transcript: "the script" }])
    get "/api/v1/clips", params: { include: "transcript" }, headers: headers
    expect(JSON.parse(response.body)["clips"][0]["transcript"]).to eq("the script")

    get "/api/v1/clips", headers: headers   # the plain list carries only a flag
    expect(JSON.parse(response.body)["clips"][0]).to include("has_transcript" => true)
  end

  it "saves a hosted cover URL and replaces an old metadata thumbnail" do
    clip = create(:clip, user_id: user_id, url: reel, platform: "facebook",
                         thumbnail_url: "https://instagram.example.com/expiring.jpg")
    permanent_url = "https://project.supabase.co/storage/v1/object/public/clip-covers/cover"

    expect(import([{ url: reel, thumbnail_url: permanent_url }])["updated"]).to eq(1)

    expect(clip.reload.thumbnail_url).to eq(permanent_url)
  end

  it "saves the category and returns it with the clip" do
    import([{ url: reel, category: "  Career " }])

    get "/api/v1/clips", headers: headers
    expect(JSON.parse(response.body)["clips"][0]["category"]).to eq("Career")
  end

  it "fills in a missing category on re-import but never changes one" do
    clip = create(:clip, user_id: user_id, url: reel, platform: "facebook")

    expect(import([{ url: reel, category: "Career" }])["updated"]).to eq(1)
    import([{ url: reel, category: "Money & Tax" }])

    expect(clip.reload.category).to eq("Career")
  end

  it "reports a clip whose category is too long and saves nothing for it" do
    json = import([{ url: reel, category: "x" * 61 }])

    expect(json["created"]).to eq(0)
    expect(json["failed"][0]["reason"]).to match(/Category is too long/)
    expect(Clip.where(user_id: user_id)).to be_empty
  end

  it "saves who made the clip and returns it" do
    import([{ url: reel, creator: " Sample Maker " }])

    get "/api/v1/clips", headers: headers
    expect(JSON.parse(response.body)["clips"][0]["creator"]).to eq("Sample Maker")
  end

  it "reports a clip whose creator name is too long" do
    json = import([{ url: reel, creator: "x" * 101 }])

    expect(json["failed"][0]["reason"]).to match(/Creator is too long/)
    expect(Clip.where(user_id: user_id)).to be_empty
  end

  it "uses the url as the title when none is given" do
    import([{ url: reel }])
    expect(Clip.last.title).to eq(reel)
  end

  it "fills only blank fields on an existing clip and keeps its tags" do
    clip = create(:clip, user_id: user_id, url: reel, platform: "facebook", title: reel,
                         lesson: "My own note")
    clip.tags << create(:tag, user_id: user_id, name: "mine")

    json = import([{ url: reel, title: "Hooks", lesson: "Imported note", transcript: "the script", tags: ["content"] }])

    expect(json).to include("created" => 0, "updated" => 1)
    expect(clip.reload).to have_attributes(title: "Hooks", lesson: "My own note", transcript: "the script")
    expect(clip.tags.map(&:name)).to match_array(%w[mine content])
  end

  it "counts nothing when the same file is imported twice" do
    items = [{ url: reel, lesson: "Open strong", tags: ["content"] }]
    import(items)
    expect(import(items)).to eq("created" => 0, "updated" => 0, "failed" => [])
    expect(Clip.where(user_id: user_id).count).to eq(1)
  end

  it "does not touch another user's clip with the same url" do
    other = create(:clip, user_id: SecureRandom.uuid, url: reel, platform: "facebook", lesson: nil)
    expect(import([{ url: reel, lesson: "mine" }])).to include("created" => 1)
    expect(other.reload.lesson).to be_nil
  end

  it "rejects links that are not http or https, and still imports the rest" do
    json = import([{ url: "javascript:alert(1)" }, { url: "not a url" }, "junk", { url: reel }])

    expect(json["created"]).to eq(1)
    expect(json["failed"].map { |f| f["url"] }).to eq(["javascript:alert(1)", "not a url", ""])
    expect(Clip.where(user_id: user_id).pluck(:url)).to eq([reel])
  end

  it "saves nothing for a clip with an invalid tag" do
    json = import([{ url: reel, tags: ["a,b"] }])
    expect(json["failed"].length).to eq(1)
    expect(Clip.where(user_id: user_id)).to be_empty
  end

  it "refuses more than 100 clips at once" do
    import(Array.new(101) { |i| { url: "https://youtu.be/#{i}" } })
    expect(response).to have_http_status(:unprocessable_entity)
    expect(Clip.count).to eq(0)
  end
end
