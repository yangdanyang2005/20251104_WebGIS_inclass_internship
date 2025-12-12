let dbData = [];
let modifiedItems = {}; 

window.switchTab = function(n) {
    $('.tab-btn').removeClass('active'); $('.tab-content').removeClass('active');
    $(`button[onclick="switchTab('${n}')"]`).addClass('active');
    $(`#tab-${n}`).addClass('active');
}

$(function() {
    loadDbData();
    $("#btnLoadDb").click(loadDbData);
    $("#btnSync").click(syncToDb);
    $("#cityFilter").on("change", function() {
        renderTable(); // 重新渲染表格
    });
    
    // --- TXT Upload Logic ---
    $("#btnTxt").click(function() {
        $.getJSON("/WebGIS_inclass/api/text", function(res) {
            $("#txtContent").text(res.success ? res.text : "ERROR: " + res.text);
        });
    });
    $("#txtUploadInput").change(function(e) {
        $("#txtFileName").text(e.target.files[0] ? `Selected: ${e.target.files[0].name}` : "");
    });
    $("#btnTxtUpload").click(function() {
        uploadFile("#txtUploadInput", "/WebGIS_inclass/api/text", () => $("#btnTxt").click());
    });

    // --- XML Logic ---
    // 1. 文件选择
    $("#xmlUploadInput").change(function(e) {
        $("#xmlFileName").text(e.target.files[0] ? `Ready: ${e.target.files[0].name}` : "");
    });
    
    // 2. 触发上传
    $("#btnXmlUpload").click(function() {
        uploadFile("#xmlUploadInput", "/WebGIS_inclass/api/xml", function() {
            $("#btnXml").click(); // 上传成功后刷新列表
        });
    });

    // 3. 读取服务器 XML
    $("#btnXml").click(function() {
        $.getJSON("/WebGIS_inclass/api/xml", function(res) {
            let tbody = $("#xmlTable tbody").empty();
            if(res.cities) res.cities.forEach(c => tbody.append(`<tr><td>${c.rank}</td><td>${c.city}</td><td>${c.gdp}</td></tr>`));
            else tbody.append(`<tr><td colspan="3">${res.msg || 'No Data'}</td></tr>`);
            $("#xmlTable tbody tr:odd").addClass("row-highlight");
        });
    });

    // 4. 本地解析自定义 XML
    $("#btnParseCustom").click(function() {
        let xmlStr = $("#customXmlInput").val();
        try {
            let parser = new DOMParser();
            let xmlDoc = parser.parseFromString(xmlStr, "text/xml");
            if (xmlDoc.getElementsByTagName("parsererror").length > 0) throw new Error("Invalid XML");
            let cities = xmlDoc.getElementsByTagName("city");
            let tbody = $("#customXmlTable tbody").empty();
            for(let i=0; i<cities.length; i++) {
                tbody.append(`<tr><td>${cities[i].getAttribute("rank")}</td><td>${cities[i].getAttribute("name")}</td><td>${cities[i].getAttribute("gdp")}</td></tr>`);
            }
            $("#customXmlTable tbody tr:odd").addClass("row-highlight");
        } catch(e) { alert(e.message); }
    });

    // --- JSON Logic Modifications ---

    // 监听 JSON 文件选择事件 (Client-side File Reader)
    $("#jsonUploadInput").change(function(e) {
        let file = e.target.files[0];
        if (!file) return;

        // 显示文件名
        $("#jsonFileName").text(`Selected: ${file.name}`);

        // 使用 FileReader 读取文件内容
        let reader = new FileReader();
        reader.onload = function(e) {
            // 将读取到的文本填充到 textarea
            $("#jsonInput").val(e.target.result);
            // 可选：读取完成后自动触发解析（如果不需要自动解析，请注释掉下面这行）
            // $("#btnParseJson").click(); 
        };
        
        // 错误处理
        reader.onerror = function() {
            alert("Failed to read file!");
        };

        reader.readAsText(file);
    });
});

// 通用文件上传函数
function uploadFile(inputId, url, successCb) {
    let file = $(inputId)[0].files[0];
    if(!file) { alert("Please select a file first."); return; }
    let formData = new FormData();
    formData.append("file", file);
    
    $.ajax({
        url: url, type: "POST", data: formData,
        processData: false, contentType: false,
        success: function(res) {
            alert(res.msg);
            if(res.success) {
                if(successCb) successCb();
                $(inputId).val(''); // Reset input
            }
        },
        error: function(err) { alert("Upload Failed: " + err.statusText); }
    });
}

function loadDbData() {
    $.getJSON("/WebGIS_inclass/api/gdp", function(res) {
        if(res.success) {
            dbData = res.data; modifiedItems = {}; populateSelect();renderTable();
        }
    });
}

// --- JSON 处理逻辑 ---
    
// 1. 简单的 Tab 切换逻辑 (针对 JSON 模块)
window.switchJsonTab = function(type) {
    $(".json-tab-content").hide();
    $("#json-" + type).show();
    // 切换按钮样式
    $(".tab-header button").removeClass("active");
    if(type === 'server') $(".tab-header button:first-child").addClass("active");
    else $(".tab-header button:last-child").addClass("active");
};

// 2. 加载服务器上的静态 JSON 文件
$("#btnLoadJson").click(function() {
    // 直接请求静态资源
    $.getJSON("/WebGIS_inclass/static/data/layer.json", function(data) {
        renderJsonTable(data);
    }).fail(function() {
        alert("Error: Could not load layer.json");
    });
});

// 3. 解析自定义输入的 JSON
$("#btnParseJson").click(function() {
    var rawStr = $("#jsonInput").val().trim();
    if (!rawStr) { alert("Please paste JSON code first."); return; }
    try {
        var data = JSON.parse(rawStr);
        renderJsonTable(data);
    } catch (e) {
        alert("Invalid JSON format: " + e.message);
    }
});

// --- 核心功能: 渲染表格并应用隔行变色 ---
function renderJsonTable(geoJson) {
    var $tbody = $("#jsonTable tbody");
    $tbody.empty(); // 清空旧数据

    // 检查 GeoJSON 结构
    if (!geoJson.features || !Array.isArray(geoJson.features)) {
        $tbody.append('<tr><td colspan="3">Invalid GeoJSON format (Missing features array)</td></tr>');
        return;
    }

    // 遍历 Features 解析属性并写入 Table
    geoJson.features.forEach(function(feature) {
        var props = feature.properties;
        // 构建 HTML 字符串
        var rowHtml = `
            <tr>
                <td>${props.rank || '-'}</td>
                <td>${props.city || 'Unknown'}</td>
                <td>${props.gdp || 0}</td>
            </tr>
        `;
        $tbody.append(rowHtml);
    });

    // 利用 jQuery 实现隔行变色
    
    // 1. 先移除之前可能存在的样式（可选）
    $("#jsonTable tbody tr").removeClass("row-highlight");

    // 2. 使用 jQuery 选择器 :odd 选中奇数行 (索引从0开始，所以视觉上是偶数行变色，反之亦然)
    // 注意：此处使用我们在 css/data.css 中已有的 .row-highlight 类
    $("#jsonTable tbody tr:odd").addClass("row-highlight");
    
    // 如果您想选中偶数行，可以使用 tr:even
    // $("#jsonTable tbody tr:even").addClass("row-highlight");
    
    alert(`Successfully parsed ${geoJson.features.length} records!`);
}
    
// --- 填充下拉框选项 ---
function populateSelect() {
    let $sel = $("#cityFilter");
    // 保留第一个默认选项，清空其余
    $sel.find('option:not(:first)').remove();
    
    // 遍历数据添加 Option
    dbData.forEach(row => {
        $sel.append(`<option value="${row.city}">${row.city}</option>`);
    });
    
}

function renderTable() {
    let tbody = $("#dbTable tbody").empty();
    
    // 获取当前筛选值
    let filterVal = $("#cityFilter").val();
    
    // 根据筛选值过滤数据
    // 如果 filterVal 为空(即选了ALL)，显示所有数据；否则只显示匹配的城市
    let displayData = filterVal ? dbData.filter(item => item.city === filterVal) : dbData;

    if (displayData.length === 0) {
        tbody.append('<tr><td colspan="4" style="text-align:center; padding:20px; color:gray;">No data matches filter</td></tr>');
        return;
    }

    displayData.forEach(row => {
        tbody.append(`
            <tr>
                <td>${row.city}</td>
                <td><input type="number" class="edit-input gdp-input" data-city="${row.city}" value="${row.gdp}"></td>
                <td><input type="text" class="edit-input note-input" data-city="${row.city}" value="${row.notes || ''}"></td>
                <td><span style="font-size:0.8em; color:var(--secondary-text);">CACHED</span></td>
            </tr>
        `);
    });

    $("#dbTable tbody tr:odd").addClass("row-highlight");

    $(".edit-input").on("change", function() {
        let city = $(this).data("city");
        let row = $(this).closest("tr");
        modifiedItems[city] = { city: city, gdp: row.find(".gdp-input").val(), notes: row.find(".note-input").val() };
        $("#syncStatus").text(`[PENDING] ${Object.keys(modifiedItems).length} changes`);
        row.find("span").text("MODIFIED").css("color", "var(--accent-purple)");
    });
}

function syncToDb() {
    if(Object.keys(modifiedItems).length === 0) return;
    $.ajax({
        url: "/WebGIS_inclass/api/update", type: "POST", contentType: "application/json",
        data: JSON.stringify(Object.values(modifiedItems)),
        success: function(res) {
            if(res.success) { alert("Database Synced!"); loadDbData(); $("#syncStatus").text(""); }
        }
    });
}
