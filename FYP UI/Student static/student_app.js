const fetchAndRenderDashboardCards = async () => {
    const statusContainer = document.getElementById('dashboard-status-container');
    const feedbackContainer = document.getElementById('dashboard-feedback-container');
    if (!statusContainer || !feedbackContainer) return;

    const studentId = 1; // 临时硬编码

    try {
        const response = await fetch(`http://127.0.0.1:5000/api/dashboard/student/${studentId}`);
        const result = await response.json();

        if (result.success) {
            const data = result.data;
            
            // 更新 TRF Submission 卡片
            const statusClass = (data.submission_status || '').toLowerCase().replace(' ', '-');
            statusContainer.innerHTML = `
                <h3>TRF Submission</h3>
                <p>Status: <span class="status ${statusClass}">${data.submission_status} ✅</span></p>
            `;

            // 更新 Feedback 卡片
            feedbackContainer.innerHTML = `
                <h3>Feedback</h3>
                <p>You have <strong>${data.unread_feedback_count} new</strong> feedback messages.</p>
            `;
        }
    } catch (error) {
        console.error('Error fetching dashboard cards:', error);
    }
};

// ===================================================================
// === STUDENT_APP.JS - FINAL, COMPLETE & VERIFIED VERSION ===
// ===================================================================


// ===================================================================
// === 1. 辅助函数 (获取并渲染数据)
// ===================================================================

const fetchAndRenderAnnouncements = async () => {
    const dashboardContainer = document.getElementById('dashboard-announcements-container');
    const listContainer = document.getElementById('announcements-list-container');
    
    // --- Dashboard 公告的逻辑 ---
    if (dashboardContainer) {
        try {
            const response = await fetch('http://127.0.0.1:5000/api/announcements');
            const data = await response.json();
            
            // 找到卡片里专门用来显示内容的 <p> 标签
            const p = dashboardContainer.querySelector('p');

            if (data.success && data.announcements.length > 0) {
                // 只更新这个 <p> 标签的文本内容
                p.textContent = `Latest: "${data.announcements[0].title}"`; // 只取最新的那一条
            } else {
                p.textContent = 'No recent announcements.';
            }
        } catch (error) {
            console.error('Error fetching dashboard announcements:', error);
            if(dashboardContainer.querySelector('p')) dashboardContainer.querySelector('p').textContent = 'Could not load.';
        }
    }

    // --- 公告列表页的逻辑 (保持不变) ---
    if (listContainer) {
        try {
            const response = await fetch('http://127.0.0.1:5000/api/announcements');
            const data = await response.json();

            if (data.success && data.announcements.length > 0) {
                listContainer.innerHTML = ''; // 列表页可以安全地清空
                data.announcements.forEach(ann => {
                    const itemDiv = document.createElement('div');
                    itemDiv.className = 'announcement-item';
                    itemDiv.innerHTML = `
                        <h3>${ann.title}</h3>
                        <p class="announcement-meta">Posted by ${ann.coordinator_name} on ${new Date(ann.created_at).toLocaleDateString()}</p>
                        <div class="announcement-body"><p>${ann.content}</p></div>
                    `;
                    listContainer.appendChild(itemDiv);
                });
            } else {
                listContainer.innerHTML = '<p>No announcements found.</p>';
            }
        } catch (error) {
            console.error('Error fetching announcements:', error);
        }
    }
};

const fetchAndRenderFeedback = async () => {
    const feedbackContainer = document.getElementById('feedback-list-container');
    if (!feedbackContainer) return;
    const studentId = 1; // 临时硬编码
    try {
        const response = await fetch(`http://127.0.0.1:5000/api/feedback/student/${studentId}`);
        const data = await response.json();
        if (data.success && data.feedback.length > 0) {
            feedbackContainer.innerHTML = '';
            data.feedback.forEach(fb => {
                const item = document.createElement('div');
                item.className = 'feedback-item';
                const date = new Date(fb.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
                item.innerHTML = `<div class="feedback-header"><strong>From: ${fb.lecturer_name}</strong><span class="feedback-date">${date}</span></div><div class="feedback-body"><p>${fb.comment}</p></div>`;
                feedbackContainer.appendChild(item);
            });
        } else {
            feedbackContainer.innerHTML = '<div class="card" style="padding: 20px;"><p>No feedback history found.</p></div>';
        }
    } catch (error) { console.error('Error fetching feedback:', error); }
};


// ===================================================================
// === 2. 主逻辑
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    const mainContentContainer = document.getElementById('dynamic-content');
    
    // --- 路由表 ---
    const routes = {
        'dashboard': '_dashboard_content.html',
        'submit-trf': '_submit_trf_content.html',
        'feedback': '_feedback_content.html',
        'announcements': '_announcements_content.html'
    };

    // --- 内容加载器 ---
    const loadContent = async (pageKey) => {
        const fileName = routes[pageKey];
        if (!fileName) return;

        const contentUrl = `../Student templates/${fileName}`;
        try {
            const response = await fetch(contentUrl);
            const content = await response.text();
            mainContentContainer.innerHTML = content;

            // --- !!! 关键修改: 我们把所有判断都放在这里 !!! ---
            
            // 当加载 Dashboard 页面时，调用所有它需要的函数
            if (pageKey === 'dashboard') {
                await fetchAndRenderAnnouncements();
                await fetchAndRenderDashboardCards(); // <--- 这是我们新增的调用
            } 
            // 当加载 Announcements 页面时，只调用它自己需要的函数
            else if (pageKey === 'announcements') {
                await fetchAndRenderAnnouncements();
            }
            // 当加载 Feedback 页面时，只调用它自己需要的函数
            else if (pageKey === 'feedback') {
                await fetchAndRenderFeedback();
            }

        } catch (error) {
            console.error('Error loading page:', error);
            mainContentContainer.innerHTML = '<h1>Error</h1><p>Could not load page content.</p>';
        }
    };
    
    // --- 侧边栏和路由控制器 ---
    const updateSidebarActiveState = (pageKey) => {
        document.querySelectorAll('.sidebar li').forEach(li => li.classList.remove('active'));
        const activeLink = document.querySelector(`.sidebar a[href="#${pageKey}"]`);
        if (activeLink) activeLink.parentElement.classList.add('active');
    };

    const router = () => {
        const hash = window.location.hash.substring(1) || 'dashboard';
        const pageKey = hash.split('/')[0];
        if (routes[pageKey]) {
            loadContent(pageKey);
            updateSidebarActiveState(pageKey);
        } else {
            window.location.hash = '#dashboard';
        }
    };
    

    mainContentContainer.addEventListener('submit', async (event) => {
        if (event.target.id === 'trf-form') {
    event.preventDefault();

    // 1. 获取表单本身
    const form = event.target;
    
    // 2. 手动从每一个输入框里收集数据，构建一个JS对象
    const submissionData = {
        student_user_id: 1, // 临时硬编码
        student_name: form.querySelector('input[name="student-name"]').value,
        student_id_no: form.querySelector('input[name="student-id"]').value,
        phone_no: form.querySelector('input[name="phone_no"]').value,
        programme: form.querySelector('input[name="student-programme"]').value,
        semester: form.querySelector('input[name="student-semester"]').value,
        project_category: form.querySelector('input[name="project-category"]:checked') ? form.querySelector('input[name="project-category"]:checked').value : null,
        proposed_project_title: form.querySelector('textarea[name="project-title"]').value,
        supervisor_id: form.querySelector('select[name="supervisor"]').value,
        co_supervisor_id: form.querySelector('select[name="co-supervisor"]').value || null,
        detail_description: form.querySelector('textarea[name="detail-desc"]').value,
        detail_problem: form.querySelector('textarea[name="detail-problem"]').value,
        detail_value: form.querySelector('textarea[name="detail-value"]').value,
        detail_scope: form.querySelector('textarea[name="detail-scope"]').value,
        detail_similar_system: form.querySelector('textarea[name="detail-similar"]').value,
        detail_features: form.querySelector('textarea[name="detail-features"]').value
    };

    // 3. 发送一个标准的 JSON 请求
    try {
        const response = await fetch('http://127.0.0.1:5000/api/submissions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json' // 明确告诉后端这是JSON
            },
            body: JSON.stringify(submissionData) // 把JS对象转换成JSON字符串
        });

        const result = await response.json();

        if (result.success) {
            alert('TRF submitted successfully!');
            window.location.hash = '#dashboard';
        } else {
            alert(`Submission failed: ${result.message}`);
        }

    } catch (error) {
        console.error('Error submitting form:', error);
        alert('An error occurred. Cannot connect to the server.');
    }
}
    });

    // --- !!! 路由初始化 (最关键的部分) !!! ---
    window.addEventListener('hashchange', router);
    router();
});