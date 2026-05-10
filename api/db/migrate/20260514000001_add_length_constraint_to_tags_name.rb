class AddLengthConstraintToTagsName < ActiveRecord::Migration[7.1]
  def up
    change_column :tags, :name, :string, limit: 50, null: false
    execute "ALTER TABLE tags ADD CONSTRAINT tags_name_no_commas CHECK (name !~ '[,\n\r\t]')"
  end

  def down
    execute "ALTER TABLE tags DROP CONSTRAINT IF EXISTS tags_name_no_commas"
    change_column :tags, :name, :string, null: false
  end
end
