FactoryBot.define do
  factory :clip do
    sequence(:url) { |n| "https://youtu.be/video#{n}" }
    platform { "youtube" }
    title { "Test Video" }
    thumbnail_url { "https://img.youtube.com/thumb.jpg" }
    user_id { SecureRandom.uuid }
  end
end
