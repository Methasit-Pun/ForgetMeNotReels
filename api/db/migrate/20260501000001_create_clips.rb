class CreateClips < ActiveRecord::Migration[7.1]
  def change
    create_table :clips, id: :uuid do |t|
      t.string :user_id, null: false
      t.text :url, null: false
      t.string :platform, null: false, default: "other"
      t.text :title
      t.text :thumbnail_url
      t.text :lesson
      t.text :next_action
      t.text :ai_summary
      t.timestamps
    end

    add_index :clips, :user_id
    add_index :clips, %i[user_id url], unique: true
  end
end
