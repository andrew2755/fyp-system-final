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
    if (!dashboardContainer && !listContainer) return;
    try {
        const response = await fetch('http://127.0.0.1:5000/api/announcements');
        const data = await response.json();
        const display = (container, announcements, isDashboard) => {
            container.innerHTML = '';
            announcements.forEach(ann => {
                if (isDashboard) {
                    const p = document.createElement('p');
                    p.textContent = `Latest: "${ann.title}"`;
                    container.appendChild(p);
                } else {
                    const item = document.createElement('div');
                    item.className = 'announcement-item';
                    item.innerHTML = `<h3>${ann.title}</h3><p class="announcement-meta">Posted by ${ann.coordinator_name} on ${new Date(ann.created_at).toLocaleDateString()}</p><div class="announcement-body"><p>${ann.content}</p></div>`;
                    container.appendChild(item);
                }
            });
        };
        if (data.success && data.announcements.length > 0) {
            if (dashboardContainer) display(dashboardContainer, data.announcements.slice(0, 2), true);
            if (listContainer) display(listContainer, data.announcements, false);
        } else {
            if (dashboardContainer) dashboardContainer.innerHTML = '<p>No recent announcements.</p>';
            if (listContainer) listContainer.innerHTML = '<p>No announcements found.</p>';
        }
    } catch (error) { console.error('Error fetching announcements:', error); }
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
    
    // --- 事件监听器 ---
    mainContentContainer.addEventListener('change', (event) => {
        if (event.target.id === 'file-upload') {
            const fileInput = event.target;
            const fileNameDisplay = document.getElementById('file-name-display');
            if (fileNameDisplay) {
                fileNameDisplay.textContent = fileInput.files.length > 0 ? fileInput.files[0].name : 'No file chosen';
            }
        }
    });

    mainContentContainer.addEventListener('submit', async (event) => {
        if (event.target.id === 'trf-form') {
            event.preventDefault();
            const formData = new FormData(event.target);
            formData.append('student_user_id', 1); // 临时硬编码
            const submissionData = {
                student_name: formData.get('student-name'),
                student_id_no: formData.get('student-id'),
                phone_no: formData.get('phone_no'),
                programme: formData.get('student-programme'),
                semester: formData.get('student-semester'),
                project_category: formData.get('project-category'),
                proposed_project_title: formData.get('project-title'),
                supervisor_id: formData.get('supervisor'),
                co_supervisor_id: formData.get('co-supervisor') || null,
                detail_description: formData.get('detail-desc'),
                detail_problem: formData.get('detail-problem'),
                detail_value: formData.get('detail-value'),
                detail_scope: formData.get('detail-scope'),
                detail_similar_system: formData.get('detail-similar'),
                detail_features: formData.get('detail-features'),
                student_user_id: 1 
            };
            try {
                const response = await fetch('http://127.0.0.1:5000/api/submissions', {
                    method: 'POST',
                    // !!! 不要设置 'Content-Type' header !!!
                    // 当你发送 FormData 时，浏览器会自动设置正确的
                    // 'Content-Type: multipart/form-data' 和必要的 boundary
                    body: formData 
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