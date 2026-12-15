# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.2].define(version: 2026_12_23_000001) do
  create_schema "auth"
  create_schema "extensions"
  create_schema "graphql"
  create_schema "graphql_public"
  create_schema "pgbouncer"
  create_schema "realtime"
  create_schema "storage"
  create_schema "vault"

  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_stat_statements"
  enable_extension "pgcrypto"
  enable_extension "plpgsql"
  enable_extension "supabase_vault"
  enable_extension "uuid-ossp"

  create_table "clip_tags", id: false, force: :cascade do |t|
    t.uuid "clip_id", null: false
    t.uuid "tag_id", null: false
    t.index ["clip_id", "tag_id"], name: "index_clip_tags_on_clip_id_and_tag_id", unique: true
    t.index ["clip_id"], name: "index_clip_tags_on_clip_id"
    t.index ["tag_id"], name: "index_clip_tags_on_tag_id"
  end

  create_table "clips", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "user_id", null: false
    t.text "url", null: false
    t.string "platform", default: "other", null: false
    t.text "title"
    t.text "thumbnail_url"
    t.text "lesson"
    t.text "next_action"
    t.text "ai_summary"
    t.string "status", default: "unseen", null: false
    t.boolean "queued", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "transcript"
    t.string "category"
    t.string "creator"
    t.index ["user_id", "created_at", "id"], name: "index_clips_on_user_id_and_created_at_and_id", order: { created_at: :desc, id: :desc }
    t.index ["user_id", "url"], name: "index_clips_on_user_id_and_url", unique: true
    t.index ["user_id"], name: "index_clips_on_user_id"
  end

  create_table "tags", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "user_id", null: false
    t.string "name", limit: 50, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "name"], name: "index_tags_on_user_id_and_name", unique: true
  end

  add_foreign_key "clip_tags", "clips"
  add_foreign_key "clip_tags", "tags"
end
