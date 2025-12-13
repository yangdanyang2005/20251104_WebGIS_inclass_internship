// --- 1. 定义地图图层 ---
const darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 18, attribution: '&copy; CARTO'
});
const lightLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 18, attribution: '&copy; CARTO'
});

// --- 2. 初始化地图 ---
var map = L.map('map', {
    center: [35, 105],
    zoom: 3,
    layers: [] // 初始不加，下面逻辑判断
});

// --- 3. 根据当前主题加载图层 ---
function updateMapLayer() {
    const isLight = document.body.getAttribute('data-theme') === 'light';
    if (isLight) {
        if (map.hasLayer(darkLayer)) map.removeLayer(darkLayer);
        if (!map.hasLayer(lightLayer)) map.addLayer(lightLayer);
    } else {
        if (map.hasLayer(lightLayer)) map.removeLayer(lightLayer);
        if (!map.hasLayer(darkLayer)) map.addLayer(darkLayer);
    }
}

// 立即执行一次
updateMapLayer();

// --- 4. 监听 base.html 发出的主题切换事件 ---
window.addEventListener('themeChanged', updateMapLayer);

var drawnItems = new L.FeatureGroup();
map.addLayer(drawnItems);
var drawControl = new L.Control.Draw({
    draw: { 
        polyline: false, circlemarker: false, marker: false,
        polygon: { shapeOptions: { color: '#00f2ff', fillOpacity: 0.2 } },
        rectangle: { shapeOptions: { color: '#00f2ff', fillOpacity: 0.2 } },
        circle: { shapeOptions: { color: '#00f2ff', fillOpacity: 0.2 } }
    },
    edit: { featureGroup: drawnItems }
});
map.addControl(drawControl);

let selectedAreaKm2 = 0;
const areaText = document.getElementById("areaText");

map.on(L.Draw.Event.CREATED, function (e) {
    drawnItems.clearLayers();
    drawnItems.addLayer(e.layer);
    updateArea(e.layer);
});
map.on(L.Draw.Event.EDITED, function (e) {
    e.layers.eachLayer(layer => updateArea(layer));
});

document.getElementById('btnClearGeom').onclick = function() {
    drawnItems.clearLayers();
    selectedAreaKm2 = 0;
    areaText.innerText = "0";
}

function updateArea(layer) {
    try {
        let areaM2 = 0;
        if (layer instanceof L.Circle) {
            areaM2 = Math.PI * layer.getRadius() ** 2;
        } else {
            areaM2 = turf.area(layer.toGeoJSON());
        }
        selectedAreaKm2 = areaM2 / 1e6;
        areaText.innerText = selectedAreaKm2.toFixed(4);
    } catch(e) { console.error(e); }
}

// Product & Cart Logic
let cart = []; let allProducts = [];
fetch('/WebGIS_inclass/api/products').then(r => r.json()).then(data => { allProducts = data; renderProducts(data); });

function renderProducts(list) {
    const container = document.getElementById('products');
    container.innerHTML = "";
    list.forEach(p => {
        const el = document.createElement('div');
        el.className = 'product-card';
        el.innerHTML = `
            <div class="product-name">${p.name}</div>
            <div class="product-desc">${p.description || 'No description'}</div>
            <div class="product-meta">
                <span class="price-tag">¥${p.price}</span>
                <span style="font-size:0.75rem; color:var(--secondary-text);">/${p.unit}</span>
            </div>`;
        el.onclick = () => showDetail(p);
        container.appendChild(el);
    });
}

document.getElementById('search').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    renderProducts(allProducts.filter(p => p.name.toLowerCase().includes(term)));
});

let currentProduct = null;
const dlg = document.getElementById('dlg');
function showDetail(p) {
    currentProduct = p;
    document.getElementById('dlgTitle').innerText = p.name;
    document.getElementById('dlgDesc').innerText = p.description || "";
    document.getElementById('dlgPrice').innerText = p.price;
    document.getElementById('dlgUnit').innerText = p.unit;
    document.getElementById('dlgProvider').innerText = p.provider || "Unknown";
    document.getElementById('dlgQty').value = 1;
    
    fetch(`/WebGIS_inclass/api/product/${p.id}`).then(r=>r.json()).then(detail => {
        const isArea = detail.metadata?.pricing?.model === "per_area";
        const areaWrap = document.getElementById('dlgAreaWrap');
        if (isArea) {
            areaWrap.style.display = "block";
            document.getElementById('dlgArea').value = selectedAreaKm2 > 0 ? selectedAreaKm2.toFixed(4) : "0";
        } else {
            areaWrap.style.display = "none";
        }
        dlg.showModal();
    });
}

document.getElementById('dlgAdd').onclick = () => {
    const qty = parseInt(document.getElementById('dlgQty').value);
    const areaInput = document.getElementById('dlgArea');
    let areaVal = (areaInput.offsetParent !== null) ? parseFloat(areaInput.value) : null;
    addToCart(currentProduct.id, qty, areaVal);
    dlg.close();
}

function addToCart(pid, qty, area) {
    const existing = cart.find(x => x.id === pid);
    if (existing) { existing.qty += qty; if(area !== null) existing.area_km2 = area; }
    else { cart.push({ id: pid, qty: qty, ...(area!==null && {area_km2:area}) }); }
    updateCartDisplay();
}

function updateCartDisplay() {
    // 如果购物车为空，直接渲染空状态，不请求API
    if (cart.length === 0) {
        renderEmptyCart();
        return;
    }

    fetch('/WebGIS_inclass/api/price', {
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ items: cart })
    }).then(r => r.json()).then(res => {
        const container = document.getElementById('cartBody');
        container.innerHTML = "";
        
        res.items.forEach((item, index) => {
            // 获取对应原始cart中的ID，用于删除操作
            const originalId = cart[index] ? cart[index].id : null;
            
            const div = document.createElement('div');
            div.className = 'cart-item-row';
            div.innerHTML = `
                <div style="flex:1">
                    <div style="display:flex; justify-content:space-between;">
                        <span style="color:var(--primary-text); margin-bottom:4px;">${item.name}</span>
                        <span class="btn-remove" onclick="removeCartItem('${originalId}')" title="Remove item">&times;</span>
                    </div>
                    <div style="font-size:0.75rem; color:var(--secondary-text);">
                        ${item.area_km2 ? `Area: ${item.area_km2} km² |` : ''} Unit: ¥${item.unit_price}
                    </div>
                </div>
                <div style="text-align:right">
                    <div style="color:var(--secondary-text)">x${item.qty}</div>
                    <div style="color:var(--accent-cyan); font-weight:bold;">¥${item.line_total}</div>
                </div>`;
            container.appendChild(div);
        });

        document.getElementById('subtotal').innerText = "¥" + res.subtotal;
        document.getElementById('total').innerText = "¥" + res.total;
    }).catch(err => {
        console.error("Price calc error:", err);
    });
}

// 辅助函数：渲染空购物车
function renderEmptyCart() {
    const container = document.getElementById('cartBody');
    container.innerHTML = '<div style="text-align:center; color:var(--secondary-text); margin-top:30px; font-family:\'Roboto Mono\';">[EMPTY]</div>';
    document.getElementById('subtotal').innerText = "¥0.00";
    document.getElementById('total').innerText = "¥0.00";
}

window.addEventListener('resize', () => { map.invalidateSize(); });

// 1. 删除购物车单项功能
window.removeCartItem = function(pid) {
    // 过滤掉匹配 ID 的项目
    cart = cart.filter(item => String(item.id) !== String(pid));
    // 重新渲染
    updateCartDisplay();
}

// 2. 结算按钮逻辑
const btnCheckout = document.getElementById('btnCheckout');
if (btnCheckout) {
    btnCheckout.onclick = function() {
        if (cart.length === 0) {
            alert("购物车为空，请先选择产品模块。\nCart is empty.");
            return;
        }

        // 简单的确认弹窗
        if (!confirm(`确认支付总金额 ${document.getElementById('total').innerText} 吗？\nConfirm checkout?`)) {
            return;
        }

        // 模拟结算过程
        const originalText = btnCheckout.innerText;
        btnCheckout.innerText = "PROCESSING...";
        btnCheckout.classList.add('checkout-loading');
        
        // 模拟 API 请求延迟
        setTimeout(() => {
            alert("✅ 订单提交成功！\nOrder placed successfully.");
            
            // 清空购物车
            cart = [];
            updateCartDisplay();
            
            // 恢复按钮状态
            btnCheckout.innerText = originalText;
            btnCheckout.classList.remove('checkout-loading');
            
            // 如果需要清空地图绘制，也可以在这里调用
            // document.getElementById('btnClearGeom').click();
        }, 1000); 
    }
}

// ======================
// Import / Export Geom
// ======================
function getSingleFeatureCollection() {
    if (drawnItems.getLayers().length === 0) return null;
    return drawnItems.toGeoJSON(); // FeatureCollection
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function loadGeoJSONToMap(geojson) {
    drawnItems.clearLayers();

    const layer = L.geoJSON(geojson, {
        style: { color: '#00f2ff', fillOpacity: 0.2 },
        pointToLayer: (f, latlng) => L.circleMarker(latlng) // 防止点数据丢失（可选）
    });

    layer.eachLayer(l => drawnItems.addLayer(l));

    // 自动缩放并更新面积（如果是面/圆等可算）
    const bounds = layer.getBounds?.();
    if (bounds && bounds.isValid()) map.fitBounds(bounds.pad(0.1));

    // 如果只允许一个区域：取第一层更新面积
    const first = drawnItems.getLayers()[0];
    if (first) updateArea(first);
}

// 1) Export GeoJSON
const btnExportGeoJSON = document.getElementById("btnExportGeoJSON");
if (btnExportGeoJSON) {
    btnExportGeoJSON.onclick = () => {
        const fc = getSingleFeatureCollection();
        if (!fc) return alert("请先绘制或导入一个区域。\nPlease draw/import an area first.");
        const blob = new Blob([JSON.stringify(fc, null, 2)], { type: "application/geo+json" });
        downloadBlob(blob, "drawn_area.geojson");
    };
}

// 2) Import GeoJSON
const btnImportGeom = document.getElementById("btnImportGeom");
const fileGeom = document.getElementById("fileGeom");

if (btnImportGeom && fileGeom) {
    btnImportGeom.onclick = () => fileGeom.click();

    fileGeom.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const name = file.name.toLowerCase();

            if (name.endsWith(".geojson") || name.endsWith(".json")) {
                const text = await file.text();
                const geojson = JSON.parse(text);
                loadGeoJSONToMap(geojson);
            } else {
                alert("不支持的文件格式。请导入 .geojson/.json 或 Shapefile(.zip)。");
            }
        } catch (err) {
            console.error(err);
            alert("导入失败：文件可能损坏或不是有效空间数据。\nImport failed.");
        } finally {
            fileGeom.value = "";
        }
    });
}
