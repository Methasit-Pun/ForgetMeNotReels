class AddTranscriptToClips < ActiveRecord::Migration[7.2]
  def change
    add_column :clips, :transcript, :text
  end
end
