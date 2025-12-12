// 【文件名: ./static/js/login.js】

// --- 密码显示/隐藏逻辑 ---
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('passwordInput');
    const eyeIcon = document.getElementById('eyeIcon');
    
    const pupilPath = '<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />';
    const eyeOutlinePath = '<path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />';
    const slashPath = '<path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18" />';

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.innerHTML = pupilPath + eyeOutlinePath;
    } else {
        passwordInput.type = 'password';
        eyeIcon.innerHTML = pupilPath + eyeOutlinePath + slashPath;
    }
}

// --- 背景轮播逻辑 ---
document.addEventListener("DOMContentLoaded", function() {
    const slides = document.querySelectorAll('.slide-item');
    
    // 如果只有一张或没有图片，不执行轮播
    if (slides.length <= 1) return;

    let currentIdx = 0;
    const intervalTime = 6000; // 每 6 秒切换一次

    setInterval(() => {
        // 移除当前活动类的 active 状态
        slides[currentIdx].classList.remove('active');
        
        // 计算下一个索引
        currentIdx = (currentIdx + 1) % slides.length;
        
        // 给下一个添加 active 状态
        slides[currentIdx].classList.add('active');
    }, intervalTime);
});