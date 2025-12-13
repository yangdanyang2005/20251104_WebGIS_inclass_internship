from flask import Flask
from config import Config
from controllers.auth_controller import auth_bp
from controllers.page_controller import main_bp
from controllers.api_controller import api_bp

# 1. 定义一个中间件类，用来处理 IIS 的虚拟目录路径
class Middleware:
    def __init__(self, app, prefix=''):
        self.app = app
        self.prefix = prefix

    def __call__(self, environ, start_response):
        # 如果请求路径以 prefix 开头 (比如 /WebGIS_inclass/)
        if environ['PATH_INFO'].startswith(self.prefix):
            # 把前缀去掉，只保留后面的部分 (变成 /)
            environ['PATH_INFO'] = environ['PATH_INFO'][len(self.prefix):]
            # 告诉 Flask 我们的脚本根目录在这里
            environ['SCRIPT_NAME'] = self.prefix
            return self.app(environ, start_response)
        else:
            return self.app(environ, start_response)

def create_app():
    app = Flask(__name__, template_folder="templates", static_folder="static")
    
    # 加载配置
    app.config.from_object(Config)

    # 注册蓝图 (Blueprints)
    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp)

    return app

# 创建应用实例
app = create_app()

# 2. 应用中间件
# 这里的 '/WebGIS_inclass' 必须和在 IIS 里的应用程序名称完全一致
# 这样部署在 IIS 时，它会自动处理路径；在本地运行时也不受影响
app.wsgi_app = Middleware(app.wsgi_app, prefix='/WebGIS_inclass')

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)