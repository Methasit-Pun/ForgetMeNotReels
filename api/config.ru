# This file is used by Rack-based servers and Vercel to start the application.
require_relative "config/environment"
require_relative "lib/vercel_content_type"

use VercelContentType
run Rails.application
Rails.application.load_server
