// --- 深色/浅色主题切换逻辑 ---
const themeBtn = document.getElementById('themeBtn');
const themeIcon = document.getElementById('themeIcon');

// 读取本地存储
const savedTheme = localStorage.getItem('theme') || 'dark';
applyTheme(savedTheme);

themeBtn.addEventListener('click', () => {
    const currentTheme = document.body.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    
    // 派发自定义事件，通知页面上的其他组件（如地图）主题已变更
    window.dispatchEvent(new Event('themeChanged'));
});

function applyTheme(theme) {
    if (theme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeIcon.textContent = '🌙'; 
    } else {
        document.body.removeAttribute('data-theme');
        themeIcon.textContent = '☀️'; 
    }
}
