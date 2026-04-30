FactoryBot.define do
  factory :tag do
    sequence(:name) { |n| "tag#{n}" }
    user_id { SecureRandom.uuid }
  end
end
