var canvasMap;
var gdpRows = [];
var isAnimating = false; // 防止重复启动动画

$(function() {
    initCanvasMapBg();
    loadDataAndDraw();

    // 监听主题切换
    window.addEventListener('themeChanged', function() {
        // 主题切换时不需要手动重绘，动画循环会自动读取新主题
    });
});

function initCanvasMapBg() {
    canvasMap = new BMap.Map("canvasMapBg");
    canvasMap.centerAndZoom(new BMap.Point(104, 35), 5); 
    canvasMap.enableScrollWheelZoom(true);
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // 监听地图点击
    canvasMap.addEventListener("click", function(e) {
        handleMapClick(e.pixel); 
    });
}

// 处理点击的函数
function handleMapClick(pixel) {
    if (!gdpRows.length) return;

    let clickX = pixel.x;
    let clickY = pixel.y;
    let gdps = gdpRows.map(r => parseFloat(r.gdp));
    let maxGdp = Math.max(...gdps);
    
    let found = false;
    
    for (let i = 0; i < gdpRows.length; i++) {
        let r = gdpRows[i];
        if (!r.lng || !r.lat) continue;

        let point = new BMap.Point(r.lng, r.lat);
        let itemPixel = canvasMap.pointToPixel(point);
        
        let val = parseFloat(r.gdp);
        // 点击判定依然使用最大半径，保证用户容易点中
        let maxRadius = (val / maxGdp) * 25 + 5; 

        let dist = Math.sqrt(Math.pow(clickX - itemPixel.x, 2) + Math.pow(clickY - itemPixel.y, 2));

        if (dist < maxRadius) {
            found = true;
            alert(`【数据详情】\n城市：${r.city}\nGDP：${r.gdp} 亿元\n排名：${r.rank || 'N/A'}`);
            if (myChart) {
                myChart.dispatchAction({
                    type: 'showTip',
                    seriesIndex: 0,
                    name: r.city
                });
            }
            break; 
        }
    }
}

function resizeCanvas() {
    let container = document.getElementById("mapContainer");
    let cvs = document.getElementById("statCanvas");
    if(container && cvs) {
        cvs.width = container.clientWidth;
        cvs.height = container.clientHeight;
        // 尺寸改变后，动画循环会自动适配新的宽高
    }
}

function loadDataAndDraw() {
    $.getJSON("/WebGIS_inclass/api/gdp", function(res) {
        if(res.success) {
            gdpRows = res.data;
            gdpRows.sort((a, b) => parseFloat(b.gdp) - parseFloat(a.gdp));
            gdpRows.forEach((item, index) => {
                item.rank = index + 1;
            });
            
            renderStats(); 
            
            // 数据加载完成后，启动动画循环
            startRenderLoop();
        } else {
            console.error("Data load failed");
        }
    });
}

// --- 启动动画循环 ---
function startRenderLoop() {
    if (isAnimating) return;
    isAnimating = true;
    
    function loop() {
        drawCanvasBubbles();
        requestAnimationFrame(loop);
    }
    loop();
}

// --- 绘制动态水波纹 ---
function drawCanvasBubbles() {
    let cvs = document.getElementById("statCanvas");
    if (!cvs || !canvasMap) return;

    let ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, cvs.width, cvs.height);

    if (gdpRows.length === 0) return;

    let gdps = gdpRows.map(r => parseFloat(r.gdp));
    let maxGdp = Math.max(...gdps);
    let minGdp = Math.min(...gdps);
    let range = maxGdp - minGdp || 1;

    let isLight = document.body.getAttribute('data-theme') === 'light';
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

    let time = Date.now();

    gdpRows.forEach(r => {
        if (!r.lng || !r.lat) return;
        
        let point = new BMap.Point(r.lng, r.lat);
        let pixel = canvasMap.pointToPixel(point);
        
        // 视口裁剪优化
        if(pixel.x < -50 || pixel.x > cvs.width + 50 || pixel.y < -50 || pixel.y > cvs.height + 50) return;

        let gdpVal = parseFloat(r.gdp);
        let ratio = (gdpVal - minGdp) / range;
        
        // 颜色计算 (保持原逻辑：绿色->红色)
        let hue = (1 - ratio) * 120;
        
        // 最大半径
        let maxRadius = (gdpVal / maxGdp) * 35 + 10; 

        // 1. 绘制中心实心点
        ctx.beginPath();
        ctx.arc(pixel.x, pixel.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 100%, 60%, 1)`;
        ctx.fill();

        // 2. 扩散波纹
        let period = 2500; 
        // rippleCount: 4 层，配合内密外疏效果更好
        let rippleCount = 4; 

        for (let i = 0; i < rippleCount; i++) {
            let offset = (period / rippleCount) * i;
            
            // rawProgress: 0.0 -> 1.0 线性增长的时间进度
            let rawProgress = ((time + offset) % period) / period;
            
            // 内密外疏
            // 使用 Math.pow(x, 2) 让半径增长呈现“先慢后快”
            // 进度小的时候（内部），半径增长慢，所以波纹会堆积在内部
            let radiusProgress = Math.pow(rawProgress, 2);
            let currentRadius = maxRadius * radiusProgress;
            
            // 内粗外细
            // 线宽随进度线性减小，中心最粗(4.5px)，边缘最细(0px)
            let currentLineWidth = 4.5 * (1 - rawProgress);

            // 透明度优化
            // 边缘渐隐
            let alpha = 1 - Math.pow(rawProgress, 1.5); 
            if (isLight) alpha *= 0.85; 

            // 避免半径极小时绘制杂点
            if (currentRadius < 0.5) continue;

            ctx.beginPath();
            ctx.arc(pixel.x, pixel.y, currentRadius, 0, Math.PI * 2);
            
            let lightness = isLight ? '40%' : '60%';
            ctx.strokeStyle = `hsla(${hue}, 100%, ${lightness}, ${alpha})`;

            // 应用动态线宽
            ctx.lineWidth = currentLineWidth;
            
            ctx.stroke();
        }
        
        // 重置阴影
        ctx.shadowBlur = 0;

        // 文字显示
        if (gdpVal > maxGdp * 0.4) {
            ctx.fillStyle = isLight ? "rgba(51,51,51,0.8)" : "rgba(255,255,255,0.8)";
            ctx.font = "bold 11px 'Roboto Mono'";
            ctx.fillText(r.city, pixel.x + 6, pixel.y - 6);
        }
    });
    
    ctx.globalCompositeOperation = 'source-over';
}

var myChart = null;

function renderStats() {
    if(!gdpRows.length) return;

    let sortedData = [...gdpRows].sort((a, b) => parseFloat(b.gdp) - parseFloat(a.gdp)).slice(0, 10);
    let xData = sortedData.map(item => item.city);
    let yData = sortedData.map(item => parseFloat(item.gdp));

    let total = gdpRows.reduce((sum, item) => sum + (parseFloat(item.gdp)||0), 0);
    let max = Math.max(...yData);
    $("#statCount").html(`${gdpRows.length}<span class="unit-tag">Cities</span>`);
    $("#statMax").html(`${max.toLocaleString()}<span class="unit-tag">亿元</span>`);
    $("#statTotal").html(`${total.toLocaleString('en-US', {maximumFractionDigits:0})}<span class="unit-tag">亿元</span>`);

    let chartDom = document.getElementById('chartContainer');
    if (!myChart) {
        myChart = echarts.init(chartDom);
        myChart.on('click', function (params) {
            let targetCity = gdpRows.find(r => r.city === params.name);
            if (targetCity && targetCity.lng && targetCity.lat) {
                let point = new BMap.Point(targetCity.lng, targetCity.lat);
                canvasMap.centerAndZoom(point, 8); 
                alert(`已定位到: ${targetCity.city}\nGDP: ${targetCity.gdp} 亿元`);
            }
        });
    }

    let isLight = document.body.getAttribute('data-theme') === 'light';
    let textColor = isLight ? '#333' : '#fff';
    
    let option = {
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { 
            type: 'category', 
            data: xData, 
            axisLabel: { color: textColor, rotate: 45 } 
        },
        yAxis: { 
            type: 'value', 
            axisLabel: { color: textColor },
            splitLine: { lineStyle: { color: isLight ? '#ccc' : '#333' } }
        },
        series: [{
            data: yData,
            type: 'bar',
            itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: '#00f2ff' },
                    { offset: 1, color: '#bc13fe' }
                ])
            },
            showBackground: true,
            backgroundStyle: { color: 'rgba(180, 180, 180, 0.2)' }
        }]
    };
    myChart.setOption(option);
    window.addEventListener('resize', () => myChart.resize());
}