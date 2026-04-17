// 在 coordinator_app.js 文件的最顶部

// --- !!! 步骤一: 添加这两个全新的函数 !!! ---

// 函数1: 获取并渲染Dashboard上的公告摘要
const fetchAndRenderDashboardAnnouncements = async () => {
    const listContainer = document.getElementById('dashboard-announcement-list');
    if (!listContainer) return;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/announcements');
        const data = await response.json();

        if (data.success && data.announcements.length > 0) {
            listContainer.innerHTML = ''; // 清空假数据
            // 只显示最新的3条公告
            data.announcements.slice(0, 3).forEach(ann => {
                const listItem = document.createElement('li');
                // 截取标题的一部分，防止过长
                const shortTitle = ann.title.length > 50 ? ann.title.substring(0, 50) + '...' : ann.title;
                listItem.innerHTML = `📌 ${shortTitle}`;
                listContainer.appendChild(listItem);
            });
        } else {
            listContainer.innerHTML = '<li>No announcements found.</li>';
        }
    } catch (error) {
        console.error('Error fetching dashboard announcements:', error);
        listContainer.innerHTML = '<li>Error loading announcements.</li>';
    }
};

// 函数2: 获取并渲染Dashboard上的项目总览统计
const fetchAndRenderDashboardSummary = async () => {
    const summaryContainer = document.getElementById('dashboard-summary-list');
    if (!summaryContainer) return;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/overview/summary');
        const data = await response.json();

        if (data.success) {
            const summary = data.summary;
            // 我们直接更新整个列表的HTML
            summaryContainer.innerHTML = `
                <li>👨‍🎓 Total Students: <strong>${summary.total_students}</strong></li>
                <li>👩‍🏫 Total Supervisors: <strong>${summary.total_supervisors}</strong></li>
                <li>📄 Projects Submitted: <strong>${summary.projects_submitted}</strong></li>
                <li>🕔 Pending Reviews: <strong>${summary.pending_reviews}</strong></li>
            `;
        }
    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
    }
};

// 在 coordinator_app.js 文件的最顶部

// --- !!! 步骤一: 添加这个全新的函数 !!! ---
const fetchAndRenderOverview = async () => {
    const overviewContainer = document.querySelector('.overview-grid');
    if (!overviewContainer) return;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/overview/summary');
        const data = await response.json();

        if (data.success) {
            const summary = data.summary;
            
            // 一个辅助函数，用来安全地更新数字
            const updateCount = (selector, count) => {
                const element = overviewContainer.querySelector(selector);
                if (element) element.textContent = count;
            };

            updateCount('.overview-item:nth-child(1) .count', summary.total_students);
            updateCount('.overview-item:nth-child(2) .count', summary.projects_submitted);
            updateCount('.overview-item:nth-child(3) .count', summary.pending_reviews);
            updateCount('.overview-item:nth-child(4) .count', summary.needs_revision);
            updateCount('.overview-item:nth-child(5) .count', summary.approved_projects);
            
            const availableSupervisorsText = `${summary.available_supervisors} / ${summary.total_supervisors}`;
            updateCount('.overview-item:nth-child(6) .count', availableSupervisorsText);
        }
    } catch (error) {
        console.error('Error fetching overview:', error);
    }
};

// 在 coordinator_app.js 文件的最顶部

// --- !!! 步骤一: 在文件最顶部，粘贴这个全新的函数 !!! ---
const fetchAndRenderQuotas = async () => {
    // 找到页面上用来显示数据的表格tbody
    // 我们需要给 _coordinator_dashboard_content.html 和 _supervisor_quota_content.html 里的表格加上id
    const quotaTableBody = document.getElementById('quota-table-body');
    if (!quotaTableBody) return;

    try {
        // 1. 调用我们刚刚测试成功的API
        const response = await fetch('http://127.0.0.1:5000/api/supervisors/quotas');
        const data = await response.json();

        if (data.success && data.quotas.length > 0) {
            quotaTableBody.innerHTML = ''; // 清空现有的假数据行
            
            // 2. 遍历从后端获取的真实数据数组
            data.quotas.forEach(lecturer => {
                // 3. 为每一位讲师，创建一个新的表格行 (<tr>)
                const row = document.createElement('tr');
                
                // 根据剩余名额决定 "Availability" 的样式
                const availabilityClass = lecturer.available_quota > 0 ? 'available' : 'full';
                const availabilityText = lecturer.available_quota > 0 ? 'Available' : 'Full';

                // 4. 动态地生成这一行的所有HTML内容
                row.innerHTML = `
                    <td>${lecturer.name}</td>
                    <td>${lecturer.total_quota}</td>
                    <td>${lecturer.assigned_count}</td>
                    <td><span class="availability ${availabilityClass}">${availabilityText}</span></td>
                    <td><button class="btn btn-secondary" data-id="${lecturer.id}" data-name="${lecturer.name}" data-quota="${lecturer.total_quota}">Edit</button></td>
                `;
                
                // 5. 把新创建的这一行，添加到表格的 tbody 里
                quotaTableBody.appendChild(row);
            });
        } else {
            quotaTableBody.innerHTML = '<tr><td colspan="5">No supervisors found.</td></tr>';
        }
    } catch (error) {
        console.error('Error fetching supervisor quotas:', error);
        quotaTableBody.innerHTML = '<tr><td colspan="5">Error loading data.</td></tr>';
    }
};

// =====================================================================
// === COORDINATOR_APP.JS - FINAL, COMPLETE & VERIFIED VERSION ===
// =====================================================================


// ===================================================================
// === 1. 辅助函数 (获取并渲染数据)
// ===================================================================

const fetchAndRenderManagedAnnouncements = async () => {
    const listContainer = document.getElementById('published-list-container');
    if (!listContainer) return;
    try {
        const response = await fetch('http://127.0.0.1:5000/api/announcements');
        const data = await response.json();
        if (data.success && data.announcements.length > 0) {
            listContainer.innerHTML = '';
            data.announcements.forEach(ann => {
                const item = document.createElement('div');
                item.className = 'announcement-manage-item';
                // 我们把公告的完整信息都存到 data 属性里，方便编辑时使用
                item.innerHTML = `
                    <p>${ann.title}</p>
                    <div class="actions">
                        <button class="btn-icon edit" data-id="${ann.id}" data-title="${ann.title}" data-content="${ann.content}">✏️</button>
                        <button class="btn-icon delete" data-id="${ann.id}">🗑️</button>
                    </div>
                `;
                listContainer.appendChild(item);
            });
        } else {
            listContainer.innerHTML = '<p>No announcements published yet.</p>';
        }
    } catch (error) { console.error('Error fetching announcements:', error); }
};


// ===================================================================
// === 2. 主逻辑
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    const mainContentContainer = document.getElementById('dynamic-content');
    
    // --- 路由表 ---
    const routes = {
        'dashboard': '_coordinator_dashboard_content.html',
        'manage-announcements': '_manage_announcements_content.html',
        'supervisor-quota': '_supervisor_quota_content.html',
        'project-overview': '_project_overview_content.html',
    };

    // --- 内容加载器 ---
    const loadContent = async (pageKey) => {
        const fileName = routes[pageKey];
        if (!fileName) return;

        const contentUrl = `../Coordinator templates/${fileName}`;
        try {
            const response = await fetch(contentUrl);
            const content = await response.text();
            mainContentContainer.innerHTML = content;
            
            // 如果加载的是管理公告页面，就立刻获取列表
            if (pageKey === 'dashboard') {
            await fetchAndRenderQuotas();
            await fetchAndRenderDashboardAnnouncements();
            await fetchAndRenderDashboardSummary();
        } 
        // 当加载 Manage Announcements 页面时，只调用它自己需要的函数
        else if (pageKey === 'manage-announcements') {
            await fetchAndRenderManagedAnnouncements();
        }
        // 当加载 Supervisor Quota 页面时，只调用它自己需要的函数
        else if (pageKey === 'supervisor-quota') {
            await fetchAndRenderQuotas();
        }
        // 当加载 Project Overview 页面时，只调用它自己需要的函数
        else if (pageKey === 'project-overview') {
            await fetchAndRenderOverview();
        }
            // (未来，我们在这里为Dashboard也添加动态数据加载函数)

        } catch (error) { console.error('Error loading page:', error); }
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
    
    // --- CLICK 事件监听器 ---
    mainContentContainer.addEventListener('click', async (event) => {
        const target = event.target;

        if (target.id === 'btn-add-announcement-dash') {
        event.preventDefault(); // 如果它是链接，阻止默认行为
        
        // 当按钮被点击时，手动改变 URL 的 hash，触发我们的路由系统
        window.location.hash = '#manage-announcements';
    }

        
        // --- 编辑公告按钮 ---
        if (target.classList.contains('edit')) {
            const id = target.dataset.id;
            const currentTitle = target.dataset.title;
            const currentContent = target.dataset.content;
            const newTitle = prompt("Edit announcement title:", currentTitle);
            if (newTitle === null || newTitle.trim() === '') return;
            const newContent = prompt("Edit announcement content:", currentContent);
            if (newContent === null) return;
            try {
                const response = await fetch(`http://127.0.0.1:5000/api/announcements/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title: newTitle, content: newContent })
                });
                const result = await response.json();
                alert(result.message);
                if (result.success) await fetchAndRenderManagedAnnouncements();
            } catch (error) { console.error('Error updating announcement:', error); }
        }

        // --- 删除公告按钮 ---
        if (target.classList.contains('delete')) {
            const id = target.dataset.id;
            if (confirm("Are you sure you want to delete this announcement?")) {
                try {
                    const response = await fetch(`http://127.0.0.1:5000/api/announcements/${id}`, { method: 'DELETE' });
                    const result = await response.json();
                    alert(result.message);
                    if (result.success) await fetchAndRenderManagedAnnouncements();
                } catch (error) { console.error('Error deleting announcement:', error); }
            }
        }
        
        // --- 编辑配额按钮 (占位符) ---
        if (target.classList.contains('btn-secondary') && target.textContent === 'Edit') {
        event.preventDefault();
        
        // 1. 从按钮的 data-* 属性中获取信息
        const lecturerId = target.dataset.id;
        const lecturerName = target.dataset.name;
        const currentQuota = target.dataset.quota;

        // 2. 弹出一个输入框
        const newQuotaString = prompt(`Enter new total quota for ${lecturerName}:`, currentQuota);

        // 3. 处理用户输入
        if (newQuotaString !== null) { // 检查用户是否点击了 "Cancel"
            const newQuota = parseInt(newQuotaString, 10); // 把输入的字符串转换成整数

            // 验证输入是否是有效的数字
            if (!isNaN(newQuota) && newQuota >= 0) {
                // 4. 调用我们刚刚创建的 PUT API
                try {
                    const response = await fetch(`http://127.0.0.1:5000/api/supervisors/quota/${lecturerId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ quota_total: newQuota })
                    });
                    const result = await response.json();
                    
                    alert(result.message); // 显示后端返回的消息

                    // 5. 如果更新成功，就自动刷新列表！
                    if (result.success) {
                        await fetchAndRenderQuotas();
                    }
                } catch (error) {
                    console.error('Error updating quota:', error);
                    alert('An error occurred while connecting to the server.');
                }
            } else {
                alert('Invalid input. Please enter a valid non-negative number.');
            }
        }
    }
});

    // --- SUBMIT 事件监听器 ---
    mainContentContainer.addEventListener('submit', async (event) => {
        if (event.target.id === 'announcement-form') {
            event.preventDefault();
            const title = document.getElementById('announcement-title').value;
            const content = document.getElementById('announcement-content').value;
            const announcementData = { title: title, content: content, coordinator_id: 3 }; // 临时
            try {
                const response = await fetch('http://127.0.0.1:5000/api/announcements', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(announcementData)
                });
                const result = await response.json();
                alert(result.message);
                if (result.success) {
                    await fetchAndRenderManagedAnnouncements();
                    document.getElementById('announcement-form').reset(); // 成功后清空表单
                }
            } catch (error) { console.error('Error publishing announcement:', error); }
        }
    });

    // --- !!! 路由初始化 (最关键的部分) !!! ---
    window.addEventListener('hashchange', router);
    router(); // 在页面第一次加载时，手动运行一次路由
});