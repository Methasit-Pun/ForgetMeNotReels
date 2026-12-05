# Vercel's Ruby handler passes the request's Content-Type as HTTP_CONTENT_TYPE.
# Rack and Rails only read CONTENT_TYPE, so without this JSON bodies are ignored.
class VercelContentType
  def initialize(app)
    @app = app
  end

  def call(env)
    env["CONTENT_TYPE"] ||= env["HTTP_CONTENT_TYPE"] if env["HTTP_CONTENT_TYPE"]
    @app.call(env)
  end
end
