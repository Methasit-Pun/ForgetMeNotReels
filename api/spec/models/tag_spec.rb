require "rails_helper"

RSpec.describe Tag, type: :model do
  describe "associations" do
    it "has many clip_tags" do
      expect(described_class.reflect_on_association(:clip_tags).macro).to eq(:has_many)
    end

    it "has many clips through clip_tags" do
      expect(described_class.reflect_on_association(:clips).macro).to eq(:has_many)
    end
  end

  describe "validations" do
    it "is valid with all required attributes" do
      tag = build(:tag)
      expect(tag).to be_valid
    end

    it "is invalid without a name" do
      tag = build(:tag, name: nil)
      expect(tag).not_to be_valid
      expect(tag.errors[:name]).to include("can't be blank")
    end

    it "is invalid without a user_id" do
      tag = build(:tag, user_id: nil)
      expect(tag).not_to be_valid
      expect(tag.errors[:user_id]).to include("can't be blank")
    end

    it "is invalid when name is duplicated for the same user" do
      user_id = SecureRandom.uuid
      create(:tag, user_id: user_id, name: "focus")
      duplicate = build(:tag, user_id: user_id, name: "focus")
      expect(duplicate).not_to be_valid
      expect(duplicate.errors[:name]).to be_present
    end

    it "allows the same name for different users" do
      create(:tag, user_id: SecureRandom.uuid, name: "focus")
      tag = build(:tag, user_id: SecureRandom.uuid, name: "focus")
      expect(tag).to be_valid
    end
  end

  describe "dependent destroy" do
    it "removes associated clip_tags when the tag is destroyed" do
      clip = create(:clip)
      tag  = create(:tag, user_id: clip.user_id)
      clip.tags << tag
      expect { tag.destroy }.to change(ClipTag, :count).by(-1)
    end

    it "does not destroy clips themselves when tag is destroyed" do
      clip = create(:clip)
      tag  = create(:tag, user_id: clip.user_id)
      clip.tags << tag
      expect { tag.destroy }.not_to change(Clip, :count)
    end
  end
end
