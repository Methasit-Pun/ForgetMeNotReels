class CreateClipTags < ActiveRecord::Migration[7.1]
  def change
    create_table :clip_tags, id: false do |t|
      t.references :clip, null: false, foreign_key: true, type: :uuid
      t.references :tag,  null: false, foreign_key: true, type: :uuid
    end

    add_index :clip_tags, %i[clip_id tag_id], unique: true
  end
end
