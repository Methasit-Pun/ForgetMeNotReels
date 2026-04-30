# This file is used by Rack-based servers and Vercel to start the application.
require_relative "config/environment"
run Rails.application
Rails.application.load_server
