# 【文件名: ./controllers/auth_controller.py】
import os
from flask import Blueprint, render_template, request, redirect, url_for, session, current_app
from models.user_model import UserModel

# 创建蓝图
auth_bp = Blueprint('auth', __name__)

@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username")
        password = request.form.get("password")
        
        user = UserModel.get_by_username_and_password(username, password)
        
        if user:
            session['user_id'] = user['id']
            session['username'] = user['username']
            # 注意：登录成功跳转到 main.index
            return redirect(url_for('main.index'))
        else:
            # 登录失败也需要重新加载背景图列表，否则报错或无图
            bg_files = get_background_images()
            return render_template("login.html", error="ACCESS DENIED / 账号或密码错误", bg_list=bg_files)
            
    # GET 请求
    bg_files = get_background_images()
    return render_template("login.html", bg_list=bg_files)

@auth_bp.route("/logout")
def logout():
    session.clear()
    return redirect(url_for('auth.login'))

def get_background_images():
    """辅助函数：获取背景图片列表"""
    try:
        # 构建绝对路径
        bg_path = os.path.join(current_app.static_folder, 'assets', 'login_background')
        
        # 如果目录不存在，返回空列表
        if not os.path.exists(bg_path):
            return []
            
        # 获取所有图片文件 (支持 .jpg, .png, .jpeg)
        files = [f for f in os.listdir(bg_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        return files
    except Exception as e:
        print(f"Error loading backgrounds: {e}")
        return []