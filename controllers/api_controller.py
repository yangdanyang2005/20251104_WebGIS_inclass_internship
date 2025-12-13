import os
import xml.etree.ElementTree as ET
from flask import Blueprint, jsonify, request, abort, current_app
from utils import login_required
from models.product_model import ProductModel
from models.data_model import GDPModel

api_bp = Blueprint('api', __name__, url_prefix='/api')

# --- Product APIs ---
@api_bp.route("/products", methods=["GET"])
@login_required
def api_products():
    q = request.args.get("q", "").strip()
    products = ProductModel.get_all(q)
    return jsonify(products)

@api_bp.route("/product/<int:pid>", methods=["GET"])
@login_required
def api_product_detail(pid: int):
    product = ProductModel.get_by_id(pid)
    if not product:
        abort(404, description="Product not found")
    return jsonify(product)

@api_bp.route("/price", methods=["POST"])
@login_required
def api_price():
    payload = request.get_json(silent=True) or {}
    items = payload.get("items", [])
    if not isinstance(items, list):
        abort(400)
    
    result = ProductModel.calculate_price(items)
    return jsonify(result)

# --- File Operations (TXT/XML) ---
# 注意：这里我们直接在控制器处理文件IO，因为逻辑较简单，
# 如果更复杂建议移入 Service 或 Model 层。

@api_bp.route('/text', methods=['GET', 'POST'])
@login_required
def api_text():
    # 使用 current_app 获取静态文件路径
    txt_path = os.path.join(current_app.static_folder, 'data', 'sample.txt')
    
    if request.method == 'POST':
        if 'file' not in request.files:
            return jsonify({'success': False, 'msg': 'No file part'})
        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'msg': 'No selected file'})
        
        try:
            os.makedirs(os.path.dirname(txt_path), exist_ok=True)
            content = file.read().decode('utf-8')
            with open(txt_path, 'w', encoding='utf-8') as f:
                f.write(content)
            return jsonify({'success': True, 'msg': 'File uploaded and saved successfully'})
        except Exception as e:
            return jsonify({'success': False, 'msg': str(e)})

    else:
        try:
            if not os.path.exists(txt_path):
                return jsonify({'success': False, 'text': "File not found."})
            with open(txt_path, 'r', encoding='utf-8') as f:
                content = f.read()
            return jsonify({'success': True, 'text': content})
        except Exception as e:
            return jsonify({'success': True, 'text': f"Error reading file: {str(e)}"})

@api_bp.route('/xml', methods=['GET', 'POST'])
@login_required
def api_xml():
    xml_path = os.path.join(current_app.static_folder, 'data', 'sample.xml')
    
    if request.method == 'POST':
        if 'file' not in request.files:
            return jsonify({'success': False, 'msg': 'No file part'})
        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'msg': 'No selected file'})
        
        try:
            os.makedirs(os.path.dirname(xml_path), exist_ok=True)
            content = file.read()
            try:
                ET.fromstring(content)
            except ET.ParseError:
                return jsonify({'success': False, 'msg': 'Uploaded file is not a valid XML.'})

            with open(xml_path, 'wb') as f:
                f.write(content)
            return jsonify({'success': True, 'msg': 'XML Database updated successfully.'})
        except Exception as e:
            return jsonify({'success': False, 'msg': str(e)})

    else:
        try:
            if not os.path.exists(xml_path):
                 return jsonify({'success': False, 'cities': [], 'msg': 'Server sample file not found'})
            tree = ET.parse(xml_path)
            root = tree.getroot()
            cities = []
            for c in root.findall('city'):
                cities.append({
                    'rank': c.get('rank'),
                    'city': c.get('name'),
                    'gdp': c.get('gdp')
                })
            return jsonify({'success': True, 'cities': cities})
        except Exception as e:
             return jsonify({'success': False, 'cities': [], 'error': str(e)})

# --- GDP Data APIs ---
@api_bp.route('/gdp')
@login_required
def api_gdp():
    try:
        data = GDPModel.get_all()
        return jsonify({'success': True, 'data': data})
    except Exception as e:
        return jsonify({'success': False, 'data': [], 'error': str(e)})

@api_bp.route('/update', methods=['POST'])
@login_required
def api_update():
    try:
        items = request.get_json(force=True)
        GDPModel.update_batch(items)
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})