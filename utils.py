import pymysql
from pymysql.cursors import DictCursor
from flask import session, redirect, url_for
from functools import wraps
from decimal import Decimal
from datetime import datetime
from config import Config

def get_conn():
    """获取数据库连接"""
    if not Config.DB_PASSWORD:
        raise ValueError("Database password not found. Please set DB_PASSWORD in .env file.")
    
    return pymysql.connect(
        host=Config.DB_HOST,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        database=Config.DB_NAME,
        port=Config.DB_PORT,
        cursorclass=DictCursor,
        charset=Config.DB_CHARSET,
        autocommit=True
    )

def login_required(f):
    """权限验证装饰器"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('auth.login')) # 注意这里路由变成了 auth.login
        return f(*args, **kwargs)
    return decorated_function

def to_serializable(obj):
    """JSON 序列化辅助函数"""
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, (datetime, )):
        return obj.isoformat()
    return obj