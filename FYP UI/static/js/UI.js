// static/js/UI.js

document.addEventListener('DOMContentLoaded', () => {

    const loginForm = document.getElementById('login-form');
    // (可选) 我们可以添加一个元素来显示错误信息
    // 请在你的UI.html里，<form>标签的上方或下方，加上 <p id="error-message" class="error"></p>
    const errorMessage = document.getElementById('error-message');

    if (loginForm) {
        
        // 我们把登录逻辑变成一个 async 函数，这样就可以使用 await
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // 阻止表单默认的刷新行为

            // 1. 从表单中收集数据
            const email = loginForm.querySelector('input[type="text"]').value;
            const password = loginForm.querySelector('input[type="password"]').value;
            const selectedRole = loginForm.querySelector('input[name="role"]:checked');
            
            if (!selectedRole) {
                alert('Please select a role!');
                return;
            }
            const role = selectedRole.value;

            // 2. !!! 核心修改: 调用后端API !!!
            try {
                // 使用 fetch API 发送一个 POST 请求到我们的后端
                const response = await fetch('http://127.0.0.1:5000/api/login', {
                    method: 'POST', // 请求方法是 POST
                    headers: {
                        'Content-Type': 'application/json' // 告诉后端我们发送的是JSON格式的数据
                    },
                    // 把我们的数据转换成JSON字符串，作为请求体发送
                    body: JSON.stringify({ email: email, password: password, role: role })
                });

                // 把从后端收到的响应转换成JSON对象
                const data = await response.json();

                // 3. 根据后端的响应来决定下一步做什么
                if (data.success) {
                    // 如果 success 是 true，登录成功！
                    alert('Login successful!'); // 显示一个成功的提示

                    // (可选) 我们可以把用户信息存到浏览器的 sessionStorage 里
                    // 这样其他页面也能知道当前是谁登录了
                    sessionStorage.setItem('loggedInUser', JSON.stringify(data.user));

                    // 根据角色执行跳转
                    let targetUrl = '';
                    switch (role) {
                        case 'student':
                            targetUrl = '../Student templates/student_main.html';
                            break;
                        case 'lecturer':
                            targetUrl = '../Lecturer templates/lecturer_main.html';
                            break;
                        case 'coordinator':
                            targetUrl = '../Coordinator templates/coordinator_main.html';
                            break;
                    }
                    window.location.href = targetUrl; // 执行跳转

                } else {
                    // 如果 success 是 false，登录失败
                    // 在页面上显示后端传回来的错误信息
                    if(errorMessage) errorMessage.textContent = data.message;
                    alert(`Login failed: ${data.message}`); // 也用弹窗提示
                }

            } catch (error) {
                // 如果发生了网络错误（比如后端服务器没开）
                console.error('Error during login:', error);
                if(errorMessage) errorMessage.textContent = 'Cannot connect to the server. Please try again later.';
                alert('Cannot connect to the server.');
            }
        });
    }
});