# GeoSmart 多模态地理信息一站式智能服务平台

**大三上 网络GIS 课间实习任务**

**GeoSmart 多模态地理信息一站式智能服务平台设计与实现**

一个基于 Flask 的 WebGIS 地图服务订购与数据可视化平台，提供地图服务管理、订单处理、数据可视化和文件操作等功能。

## 🌟 项目特点

- 🗺️ **地图服务管理**：支持地图服务产品的浏览、搜索和订购
- 📊 **数据可视化**：提供数据可视化分析和展示功能
- 📁 **文件处理**：支持 TXT、XML、JSON 等多种数据格式的读写
- 🔐 **用户认证**：完整的用户登录认证系统
- 🎨 **现代化界面**：响应式设计，支持主题切换
- 🚀 **生产就绪**：支持 IIS 部署，包含完整的配置文件

## 📋 目录结构

```
.
├── app.py                  # Flask 应用入口
├── config.py              # 配置文件
├── utils.py               # 工具函数（登录验证等）
├── web.config             # IIS 部署配置
├── .env                   # 环境变量配置
├── controllers/           # 控制器层
│   ├── auth_controller.py    # 认证控制器
│   ├── page_controller.py    # 页面路由控制器
│   └── api_controller.py     # API 接口控制器
├── models/                # 数据模型层
│   ├── user_model.py         # 用户模型
│   ├── product_model.py      # 产品模型
│   └── data_model.py         # 数据模型（GDP等）
├── static/                # 静态资源
│   ├── css/                  # 样式文件
│   ├── js/                   # JavaScript 文件
│   ├── assets/               # 图片等资源
│   └── data/                 # 数据文件
└── templates/             # HTML 模板
    ├── base.html             # 基础模板
    ├── login.html            # 登录页面
    ├── home.html             # 控制台首页
    ├── order.html            # 订购系统
    ├── visual.html           # 可视化页面
    └── data.html             # 数据核心页面
```

## 🚀 快速开始

### 前置要求

- Python 3.7+
- MySQL 数据库
- pip 包管理器

### 安装步骤

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd 20251104_webgis_inclass
   ```

2. **安装依赖**
   ```bash
   pip install -r requirements.txt
   ```
   
   主要依赖包：
   - Flask
   - python-dotenv
   - pymysql（或其他 MySQL 驱动）

3. **配置环境变量**
   
   创建 `.env` 文件并配置以下变量：
   ```env
   FLASK_SECRET_KEY=your_secret_key_here
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=map_service_order
   DB_PORT=3306
   ```

4. **初始化数据库**
   
   创建数据库并导入必要的表结构（根据 models 定义）

5. **运行应用**
   ```bash
   python app.py
   ```
   
   应用将在 `http://localhost:8000` 启动

## 📚 功能模块

### 1. 用户认证系统
- 用户登录/登出
- Session 管理
- 路由保护（`@login_required` 装饰器）

### 2. 服务订购系统
- 产品列表查询和搜索
- 产品详情查看
- 价格计算
- 订单管理

### 3. 数据可视化
- GDP 数据展示
- 图表渲染
- 数据分析

### 4. 数据管理
- TXT 文件读写
- XML 文件处理
- JSON 数据操作
- GeoJSON 图层数据管理

## 🔌 API 接口

### 产品相关

- `GET /api/products?q=keyword` - 获取产品列表（支持搜索）
- `GET /api/product/<id>` - 获取产品详情
- `POST /api/price` - 计算订单价格

### 数据操作

- `GET /api/text` - 读取文本文件
- `POST /api/text` - 上传文本文件
- `GET /api/xml` - 读取 XML 文件
- `POST /api/xml` - 上传 XML 文件
- `GET /api/json` - 读取 JSON 文件
- `POST /api/json` - 上传 JSON 文件
- `GET /api/layer` - 读取 GeoJSON 图层数据
- `POST /api/layer` - 保存 GeoJSON 图层数据

### 可视化数据

- `GET /api/gdp/data` - 获取 GDP 数据

## 🌐 IIS 部署

项目已配置支持 IIS 部署：

1. 确保安装了 Python 和 wfastcgi 模块
   ```bash
   pip install wfastcgi
   wfastcgi-enable
   ```

2. 在 IIS 中创建应用程序，名称为 `WebGIS_inclass`

3. 配置应用程序池使用 "无托管代码"

4. 项目已包含 `web.config` 文件，IIS 将自动使用该配置

5. 确保 `.env` 文件中的数据库配置正确

## 🎨 页面路由

- `/` - 控制台首页
- `/login` - 登录页面
- `/logout` - 退出登录
- `/order` - 服务订购系统
- `/visual` - 数据可视化
- `/data` - 数据管理核心

## 🔧 配置说明

### config.py

主要配置项：
- `SECRET_KEY`: Flask 会话密钥
- `DB_HOST`: 数据库主机地址
- `DB_USER`: 数据库用户名
- `DB_PASSWORD`: 数据库密码
- `DB_NAME`: 数据库名称
- `DB_PORT`: 数据库端口（默认 3306）

### 中间件

项目包含自定义中间件用于处理 IIS 虚拟目录路径：
- 自动处理 `/WebGIS_inclass` 前缀
- 支持本地开发和生产部署

## 🛠️ 开发说明

### 添加新页面

1. 在 `templates/` 创建 HTML 模板
2. 在 `controllers/page_controller.py` 添加路由
3. 在 `static/css/` 和 `static/js/` 添加对应样式和脚本

### 添加新 API

1. 在 `controllers/api_controller.py` 添加路由处理
2. 在 `models/` 创建对应的数据模型
3. 使用 `@login_required` 装饰器保护需要认证的接口

## 📞 联系方式

如有问题或建议，请联系：[yangdanyang@whu.edu.cn](yangdanyang@whu.edu.cn)、[yangdanyang2005@qq.com](yangdanyang2005@qq.com)

---

**注意**：生产环境部署时，请确保：
- 使用强密码和安全的 SECRET_KEY
- 配置适当的数据库访问权限
- 启用 HTTPS
- 定期备份数据库
- 查看和监控日志文件（logs/ 目录）
