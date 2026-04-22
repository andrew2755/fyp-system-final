const fetchAndRenderAllSubmissions = async () => {
        const tableBody = document.querySelector('.main-content table tbody');
        if (!tableBody) return;

        try {
            const response = await fetch('http://127.0.0.1:5000/api/submissions/all');
            const data = await response.json();
            if (data.success && data.submissions.length > 0) {
                tableBody.innerHTML = '';
                data.submissions.forEach(submission => {
                    const row = document.createElement('tr');
                    const statusClass = (submission.status || '').toLowerCase().replace(' ', '-');
                    // 这里的按钮都指向详情页，让讲师可以查看任何人的详情
                    row.innerHTML = `
                        <td>${submission.student_name || 'N/A'}</td>
                        <td>${submission.proposed_project_title || 'N/A'}</td>
                        <td>${new Date(submission.created_at).toLocaleDateString()}</td>
                        <td><span class="status ${statusClass}">${submission.status}</span></td>
                        <td><a href="#give-feedback/${submission.id}" class="btn btn-view">View Details</a></td>
                    `;
                    tableBody.appendChild(row);
                });
            } else {
                tableBody.innerHTML = '<tr><td colspan="5">No submissions found in the system.</td></tr>';
            }
        } catch (error) {
            console.error('Error fetching all submissions:', error);
        }
    };

// ===================================================================
// === LECTURER_APP.JS - FINAL, COMPLETE, & FORMATTED VERSION ===
// ===================================================================


// ===================================================================
// === 1. 辅助函数 (负责从后端获取数据并渲染到页面)
// ===================================================================

/**
 * 获取并渲染最新的公告
 */
const fetchAndRenderAnnouncements = async () => {
    const dashboardContainer = document.getElementById('dashboard-announcements-container');
    const listContainer = document.getElementById('announcements-list-container');
    if (!dashboardContainer && !listContainer) return;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/announcements');
        const data = await response.json();

        const displayAnnouncements = (container, announcements, isDashboard) => {
            container.innerHTML = '';
            announcements.forEach(ann => {
                if (isDashboard) {
                    const p = document.createElement('p');
                    p.textContent = `Latest: "${ann.title}"`;
                    container.appendChild(p);
                } else {
                    const itemDiv = document.createElement('div');
                    itemDiv.className = 'announcement-item';
                    itemDiv.innerHTML = `
                        <h3>${ann.title}</h3>
                        <p class="announcement-meta">Posted by ${ann.coordinator_name} on ${new Date(ann.created_at).toLocaleDateString()}</p>
                        <div class="announcement-body"><p>${ann.content}</p></div>
                    `;
                    container.appendChild(itemDiv);
                }
            });
        };

        if (data.success && data.announcements.length > 0) {
            if (dashboardContainer) displayAnnouncements(dashboardContainer, data.announcements.slice(0, 2), true);
            if (listContainer) displayAnnouncements(listContainer, data.announcements, false);
        } else {
            if (dashboardContainer) dashboardContainer.innerHTML = '<p>No recent announcements.</p>';
            if (listContainer) listContainer.innerHTML = '<p>No announcements found.</p>';
        }
    } catch (error) {
        console.error('Error fetching announcements:', error);
    }
};

/**
 * 获取并渲染分配给该讲师的学生提交项列表
 */
const fetchAndRenderSubmissions = async () => {
    // !!! 关键修改: 从 sessionStorage 里获取当前登录的用户信息 !!!
    const loggedInUserString = sessionStorage.getItem('loggedInUser');
    
    // 安全检查：如果找不到用户信息（比如用户直接访问URL），就什么也不做
    if (!loggedInUserString) {
        console.error("No logged in user found!");
        // (可选) 可以在这里跳转回登录页
        // window.location.href = '../templates/UI.html'; 
        return;
    }

    const loggedInUser = JSON.parse(loggedInUserString);
    const lecturerId = loggedInUser.id; // 从用户信息中提取出ID

    const tableBody = document.querySelector('.main-content table tbody');
    if (!tableBody) return;

    try {
        // 现在，我们使用从 sessionStorage 获取到的真实ID来调用API
        const response = await fetch(`http://127.0.0.1:5000/api/submissions/lecturer/${lecturerId}`);
        const data = await response.json();
        if (data.success && data.submissions.length > 0) {
            tableBody.innerHTML = '';
            data.submissions.forEach(submission => {
                const row = document.createElement('tr');
                const statusClass = (submission.status || '').toLowerCase().replace(' ', '-');
                row.innerHTML = `
                    <td>${submission.student_name || 'N/A'}</td>
                    <td>${submission.proposed_project_title || 'N/A'}</td>
                    <td>${new Date(submission.created_at).toLocaleDateString()}</td>
                    <td><span class="status ${statusClass}">${submission.status}</span></td>
                    <td><a href="#give-feedback/${submission.id}" class="btn btn-review">Review</a></td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            tableBody.innerHTML = '<tr><td colspan="5">No submissions found.</td></tr>';
        }
    } catch (error) {
        console.error('Error fetching submissions:', error);
    }
};

/**
 * 获取并渲染单个提交项的详细信息
 */
const fetchAndRenderSubmissionDetails = async (submissionId) => {
    try {
        const response = await fetch(`http://127.0.0.1:5000/api/submission/${submissionId}`);
        const data = await response.json();

        if (data.success) {
            const details = data.submission;
            
            // 我们的辅助函数，保持不变
            const updateTextById = (id, text) => {
                const el = document.getElementById(id);
                if (el) el.textContent = text || 'N/A';
            };
            
            console.log("Submission details loaded:", details);

            // --- !!! 关键修改: 我们现在用从 details 对象里获取的真实数据来填充 !!! ---
            // 之前，这里有一部分是从 users 表 JOIN 来的，现在全部从 submissions 表的快照里读取

            // 学生信息 (来自 submissions 表的快照)
            updateTextById('detail-student-name', details.student_name);
            updateTextById('detail-student-id', details.student_id_no);
            updateTextById('detail-phone', details.phone_no);
            updateTextById('detail-programme', details.programme);
            updateTextById('detail-semester', details.semester);

            // 项目信息 (保持不变)
            updateTextById('detail-category', details.project_category);
            updateTextById('detail-title', details.proposed_project_title);
            
            // 导师信息 (保持不变)
            updateTextById('detail-supervisor', details.supervisor_name);
            updateTextById('detail-co-supervisor', details.co_supervisor_name);

            // 6个详情框 (保持不变)
            updateTextById('detail-box-description', details.detail_description);
            updateTextById('detail-box-problem', details.detail_problem);
            updateTextById('detail-box-value', details.detail_value);
            updateTextById('detail-box-scope', details.detail_scope);
            updateTextById('detail-box-similar', details.detail_similar_system);
            updateTextById('detail-box-features', details.detail_features);


        } else {
            // ... (错误处理保持不变)
        }
    } catch (error) {
        console.error('Error fetching submission details:', error);
    }
};

/**
 * 获取并渲染里程碑表单的学生列表
 */
const fetchAndRenderMilestoneList = async () => {
    // 1. 从 sessionStorage 获取当前登录的用户信息
    const loggedInUserString = sessionStorage.getItem('loggedInUser');
    if (!loggedInUserString) {
        console.error("No logged in user found for fetching milestones.");
        return;
    }
    const loggedInUser = JSON.parse(loggedInUserString);
    const lecturerId = loggedInUser.id; // 获取真实的讲师ID

    // 2. 找到用来显示列表的容器
    const listContainer = document.querySelector('#milestone-list-view .student-list');
    if (!listContainer) return;

    try {
        // 3. 使用真实的讲师ID来调用API
        const response = await fetch(`http://127.0.0.1:5000/api/milestone-forms/${lecturerId}`);
        const data = await response.json();

        if (data.success && data.forms.length > 0) {
            listContainer.innerHTML = ''; // 清空 "Loading..."
            // 4. 遍历返回的每一个表单数据，动态创建列表项
            data.forms.forEach(form => {
                const item = document.createElement('a');
                item.href = '#';
                item.className = 'student-list-item';
                item.dataset.formId = form.id; // 把表单的唯一ID存起来，方便点击时使用

                item.innerHTML = `
                    <div class="student-info">
                        <strong>${form.student_name}</strong>
                        <span>${form.fyp_title}</span>
                    </div>
                    <div class="student-progress">
                        <span>Progress: ${form.progress}</span>
                        <div class="progress-bar"><div class="progress-fill" style="width: ${form.progress_percent}%;"></div></div>
                    </div>
                `;
                listContainer.appendChild(item);
            });
        } else {
            // 如果没有数据，显示提示信息
            listContainer.innerHTML = '<p style="padding: 20px;">No milestone forms created yet. Click "+ Create New Form" to start.</p>';
        }
    } catch (error) {
        console.error('Error fetching milestone list:', error);
        listContainer.innerHTML = '<p style="padding: 20px; color: red;">Error loading data.</p>';
    }
};

/**
 * 获取并渲染单个里程碑表单的详细信息
 */
const fetchAndRenderMilestoneDetails = async (formId) => {
    const formView = document.getElementById('milestone-form-view');
    if (!formView) return;
    try {
        const response = await fetch(`http://127.0.0.1:5000/api/milestone-form/${formId}`);
        const data = await response.json();
        if (data.success) {
            const form = data.form;
            formView.querySelector('#form-fyp-title').value = form.fyp_title;
            formView.querySelector('#form-student-name').value = form.student_name;
            formView.querySelector('#form-student-id').value = form.student_id_no;
            formView.querySelector('#form-supervisor-name').value = form.supervisor_name;
            form.entries.forEach(entry => {
                const row = formView.querySelector(`tbody tr:nth-child(${entry.milestone_number})`);
                if (row) {
                    row.querySelector('.score-input').value = entry.score || '';
                    const approveBtn = row.querySelector('.btn-verify');
                    if (entry.status === 'approved') {
                        approveBtn.textContent = 'Approved';
                        approveBtn.classList.add('approved');
                        approveBtn.disabled = true;
                    } else {
                        approveBtn.textContent = 'Approve';
                        approveBtn.classList.remove('approved');
                        approveBtn.disabled = false;
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error fetching milestone details:', error);
    }
};


// ===================================================================
// === 2. 主逻辑 (当页面加载时运行)
// ===================================================================

document.addEventListener('DOMContentLoaded', () => {
    const mainContentContainer = document.getElementById('dynamic-content');
    
    // --- 路由表 ---
    const routes = {
        'dashboard': '_lecturer_dashboard_content.html',
        'student-submissions': '_student_submissions_content.html',
        'all-submissions': '_all_submissions_content.html', 
        'give-feedback': '_give_feedback_content.html',
        'milestones': '_milestones_content.html',
        'announcements': '_announcements_content.html'
    };

    // --- 内容加载器 ---
    const loadContent = async (pageKey, pageId) => {
        const fileName = routes[pageKey];
        if (!fileName) return;

        const contentUrl = `../Lecturer templates/${fileName}`;
        try {
            const response = await fetch(contentUrl);
            const content = await response.text();
            mainContentContainer.innerHTML = content;

            // 根据 pageKey 调用对应的渲染函数
            if (pageKey === 'dashboard' || pageKey === 'student-submissions') {
                await fetchAndRenderSubmissions();
            }
            if (pageKey === 'all-submissions') {
                await fetchAndRenderAllSubmissions(); // 获取“全部”学生
            }
            if (pageKey === 'dashboard' || pageKey === 'announcements') {
                await fetchAndRenderAnnouncements();
            }
            if (pageKey === 'give-feedback' && pageId) {
                await fetchAndRenderSubmissionDetails(pageId);
            }
            if (pageKey === 'milestones') {
                await fetchAndRenderMilestoneList(2); // 临时硬编码讲师ID=2
            }
        } catch (error) {
            console.error('Error loading page:', error);
        }
    };
    
    // --- 侧边栏高亮控制器 ---
    const updateSidebarActiveState = (pageKey) => {
        document.querySelectorAll('.sidebar li').forEach(li => {
            li.classList.remove('active');
        });
        const activeLink = document.querySelector(`.sidebar a[href^="#${pageKey}"]`);
        if (activeLink) {
            activeLink.parentElement.classList.add('active');
        }
    };

    // --- 路由器 ---
    const router = () => {
        const hash = window.location.hash.substring(1) || 'dashboard';
        const pageKey = hash.split('/')[0];
        const pageId = hash.split('/')[1];

        if (routes[pageKey]) {
            loadContent(pageKey, pageId);
            updateSidebarActiveState(pageKey);
        } else {
            window.location.hash = '#dashboard';
        }
    };
    
    // --- CLICK 事件总控制器 ---
    mainContentContainer.addEventListener('click', async (event) => {
        const target = event.target;
        
        // --- Milestones 页面的视图切换逻辑 ---
        const listView = document.getElementById('milestone-list-view');
        const formView = document.getElementById('milestone-form-view');

        if (target.id === 'btn-create-new' && listView && formView) {
            listView.style.display = 'none';
            formView.style.display = 'block';
            formView.dataset.formId = ''; 
            const form = formView.querySelector('form, table');
            if(form) form.closest('div.card').querySelector('form').reset();
        }
        const studentItem = target.closest('.student-list-item');
        if (studentItem && listView && formView) {
            event.preventDefault();
            const formId = studentItem.dataset.formId;
            await fetchAndRenderMilestoneDetails(formId);
            listView.style.display = 'none';
            formView.style.display = 'block';
            formView.dataset.formId = formId;
        }
        if (target.id === 'btn-back-to-list' && listView && formView) {
            await fetchAndRenderMilestoneList(2); // 返回时刷新列表
            listView.style.display = 'block';
            formView.style.display = 'none';
        }
        if (target.classList.contains('btn-verify') && !target.disabled) {
            target.textContent = 'Approved';
            target.classList.add('approved');
            target.disabled = true;
        }
    });

    // --- SUBMIT 事件总控制器 ---
    mainContentContainer.addEventListener('submit', async (event) => {

    // --- 逻辑1: 处理 Feedback 表单的提交 ---
    // 当提交的表单ID是 'feedback-form' 时执行
    if (event.target.id === 'feedback-form') {
        event.preventDefault(); // 阻止页面刷新
        
        const submissionId = window.location.hash.split('/')[1];
        if (!submissionId) {
            return alert('Error: Submission ID not found.');
        }

        // 从 sessionStorage 获取当前登录的用户信息
        const loggedInUserString = sessionStorage.getItem('loggedInUser');
        if (!loggedInUserString) {
            return alert('Error: User not logged in. Please log in again.');
        }
        const loggedInUser = JSON.parse(loggedInUserString);
        
        // 收集反馈表单的数据
        const comment = document.getElementById('feedback-comments').value;
        const newStatus = document.querySelector('input[name="status"]:checked').value;
        
        const feedbackData = { 
            lecturer_id: loggedInUser.id, // 使用从 sessionStorage 获取的真实讲师ID
            comment: comment, 
            new_status: newStatus 
        };

        // 调用提交反馈的API
        try {
            const response = await fetch(`http://127.0.0.1:5000/api/submission/${submissionId}/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(feedbackData)
            });
            const result = await response.json();
            if (result.success) {
                alert('Feedback submitted successfully!');
                window.location.hash = '#student-submissions'; // 成功后返回列表页
            } else {
                alert(`Error: ${result.message}`);
            }
        } catch (error) { 
            console.error('Error submitting feedback:', error); 
            alert('An error occurred while submitting feedback.');
        }
    }

    // --- 逻辑2: 处理 Milestones 表单的提交 ---
    // 当提交的表单ID是 'milestone-form' 时执行
    if (event.target.id === 'milestone-form') {
        event.preventDefault(); // 阻止页面刷新
        
        const formView = document.getElementById('milestone-form-view');
        if (!formView) return;

        const loggedInUserString = sessionStorage.getItem('loggedInUser');
        if (!loggedInUserString) {
            return alert('Error: User not logged in. Please log in again.');
        }
        const loggedInUser = JSON.parse(loggedInUserString);

        // 获取当前是在“编辑”(有ID)还是“新建”(无ID)模式
        const formId = formView.dataset.formId;

        // 1. 收集所有表单数据
        const dataToSave = {
            lecturer_user_id: loggedInUser.id, // 使用真实的讲师ID
            student_name: formView.querySelector('#form-student-name').value,
            student_id_no: formView.querySelector('#form-student-id').value,
            fyp_title: formView.querySelector('#form-fyp-title').value,
            supervisor_name: formView.querySelector('#form-supervisor-name').value,
            entries: []
        };
        
        // 遍历表格的每一行，收集分数和状态
        formView.querySelectorAll('tbody tr').forEach((row, index) => {
            const verifyBtn = row.querySelector('.btn-verify');
            dataToSave.entries.push({
                milestone_number: index + 1,
                // 获取输入框的当前值，如果是空字符串则设为null
                score: row.querySelector('.score-input').value || null,
                // 检查 "Approve" 按钮的 disabled 属性来判断状态
                status: verifyBtn && verifyBtn.disabled ? 'approved' : 'pending'
            });
        });

        // 2. 决定API的URL和方法
        const method = formId ? 'PUT' : 'POST';
        const url = formId ? `http://127.0.0.1:5000/api/milestone-form/${formId}` : 'http://127.0.0.1:5000/api/milestone-form';

        // 3. 发送API请求
        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSave)
            });
            const result = await response.json();
            if (result.success) {
                alert(result.message);
                // 保存成功后，直接切换视图并强制刷新列表
                const listView = document.getElementById('milestone-list-view');
                if (listView) {
                    await fetchAndRenderMilestoneList();
                    listView.style.display = 'block';
                    formView.style.display = 'none';
                } else {
                    window.location.hash = '#milestones'; // 备用方案
                }
            } else {
                alert(`Error: ${result.message}`);
            }
        } catch (error) { 
            console.error('Error saving milestone form:', error); 
            alert('An error occurred while saving.');
        }
    }
});

    // --- 路由初始化 ---
    window.addEventListener('hashchange', router);
    router();
});