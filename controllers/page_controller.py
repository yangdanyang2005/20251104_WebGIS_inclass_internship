from flask import Blueprint, render_template
from utils import login_required

main_bp = Blueprint('main', __name__)

@main_bp.route("/")
@login_required
def index():
    return render_template("home.html", page_title="控制台概览 / DASHBOARD")

@main_bp.route("/order")
@login_required
def page_order():
    return render_template("order.html", page_title="服务订购系统 / ORDER SYSTEM")

@main_bp.route("/visual")
@login_required
def page_visual():
    return render_template("visual.html", page_title="可视化情报局 / VISUALIZATION")

@main_bp.route("/data")
@login_required
def page_data():
    return render_template("data.html", page_title="数据核心 / DATA CORE")