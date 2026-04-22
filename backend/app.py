import os # 在文件的最顶部，加上这个导入
from werkzeug.utils import secure_filename # 在顶部也加上这个

# backend/app.py

# 1. 导入我们需要的工具
from flask import Flask, jsonify, request,  session
# 导入我们新安装的官方MySQL连接器
import mysql.connector
# 导入我们新安装的CORS工具
from flask_cors import CORS

# 2. 创建 Flask 应用实例
app = Flask(__name__)
UPLOAD_FOLDER = 'uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
# 初始化CORS，允许我们的前端(来自不同地址)访问后端API
CORS(app)

# 3. !!! 关键: 数据库配置保持不变，但我们换一种连接方式 !!!
db_config = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'fyp_hub_db'
}

# 一个辅助函数，用来获取数据库连接
def get_db_connection():
    return mysql.connector.connect(**db_config)


# =============================================================
# === 我们的第一个API接口：登录功能 (/api/login) ===
# =============================================================
@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data['email']
    password = data['password']
    role = data['role']

    try:
        # 4. 获取数据库连接和游标
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 5. SQL查询语句和执行 (这部分完全不变)
        query = "SELECT * FROM users WHERE email = %s AND password = %s AND role = %s"
        cursor.execute(query, (email, password, role))
        user = cursor.fetchone()
        
        # 6. 关闭连接和游标
        cursor.close()
        conn.close()

        # 7. 返回响应 (这部分完全不变)
        if user:
            return jsonify({'success': True, 'message': 'Login successful', 'user': user})
        else:
            return jsonify({'success': False, 'message': 'Invalid email, password, or role'}), 401

    except Exception as e:
        print(f"An error occurred: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第二个API接口：处理TRF表单提交 (简化版 - 无文件上传) ===
# =============================================================
@app.route('/api/submissions', methods=['POST'])
def handle_submission():
    # 1. 直接获取前端发送的JSON数据
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'No data provided'}), 400

    try:
        # 2. 从 data 中提取所有文本字段
        student_user_id = data.get('student_user_id')
        supervisor_id = data.get('supervisor_id')
        co_supervisor_id = data.get('co_supervisor_id')
        student_name = data.get('student_name')
        student_id_no = data.get('student_id_no')
        phone_no = data.get('phone_no')
        programme = data.get('programme')
        semester = data.get('semester')
        project_category = data.get('project_category')
        proposed_project_title = data.get('proposed_project_title')
        detail_description = data.get('detail_description')
        detail_problem = data.get('detail_problem')
        detail_value = data.get('detail_value')
        detail_scope = data.get('detail_scope')
        detail_similar_system = data.get('detail_similar_system')
        detail_features = data.get('detail_features')
        
        # 3. 准备一个不包含 document_path 的SQL插入语句
        query = """
            INSERT INTO submissions (
                student_user_id, supervisor_user_id, co_supervisor_user_id,
                student_name, student_id_no, phone_no, programme, semester,
                project_category, proposed_project_title,
                detail_description, detail_problem, detail_value,
                detail_scope, detail_similar_system, detail_features,
                status 
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        values = (
            student_user_id, supervisor_id, co_supervisor_id,
            student_name, student_id_no, phone_no, programme, semester,
            project_category, proposed_project_title,
            detail_description, detail_problem, detail_value,
            detail_scope, detail_similar_system, detail_features,
            'submitted' 
        )

        # 4. 连接数据库并执行
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(query, values)
        conn.commit()
        
        cursor.close()
        conn.close()

        return jsonify({'success': True, 'message': 'Submission successful!'})

    except Exception as e:
        print(f"Submission error: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第三个API接口：获取某位讲师的所有提交项 ===
# =============================================================
# <int:lecturer_id> 是一个动态部分，Flask会把URL里的数字作为参数传给函数
@app.route('/api/submissions/lecturer/<int:lecturer_id>', methods=['GET'])
def get_lecturer_submissions(lecturer_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # !!! 关键修改: 我们不再需要JOIN users表了 !!!
        # 直接从 submissions 表里选择所有需要的字段，包括 student_name
        query = """
            SELECT 
                id, 
                student_name, 
                proposed_project_title, 
                created_at, 
                status 
            FROM submissions
            WHERE supervisor_user_id = %s
            ORDER BY created_at DESC
        """
        
        cursor.execute(query, (lecturer_id,))
        submissions = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'submissions': submissions})

    except Exception as e:
        print(f"An error occurred while fetching submissions: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第四个API接口：获取单个提交项的详细信息 (最终JOIN版) ===
# =============================================================
@app.route('/api/submission/<int:submission_id>', methods=['GET'])
def get_submission_details(submission_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # !!! 关键修改: 我们恢复并优化了JOIN查询 !!!
        # 这个查询会:
        # 1. 从 submissions 表 (s) 获取所有快照信息 (*)。
        # 2. LEFT JOIN users 表 (作为 supervisor)，根据 supervisor_user_id 获取导师的名字。
        # 3. LEFT JOIN users 表 (作为 co_supervisor)，根据 co_supervisor_user_id 获取副导师的名字。
        query = """
            SELECT 
                s.*, 
                supervisor.name AS supervisor_name,
                co_supervisor.name AS co_supervisor_name
            FROM submissions s
            LEFT JOIN users supervisor ON s.supervisor_user_id = supervisor.id
            LEFT JOIN users co_supervisor ON s.co_supervisor_user_id = co_supervisor.id
            WHERE s.id = %s
        """
        
        cursor.execute(query, (submission_id,))
        submission = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        if submission:
            # 现在，返回的 submission 对象里，既包含了所有 s.* 的快照字段，
            # 也包含了新JOIN出来的 supervisor_name 和 co_supervisor_name。
            return jsonify({'success': True, 'submission': submission})
        else:
            return jsonify({'success': False, 'message': 'Submission not found'}), 404

    except Exception as e:
        print(f"An error occurred while fetching submission details: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === 第五个API接口：讲师提交反馈并更新状态 ===
# =============================================================
@app.route('/api/submission/<int:submission_id>/feedback', methods=['POST'])
def submit_feedback(submission_id):
    data = request.get_json()
    
    lecturer_id = data.get('lecturer_id') # 之后会从session获取
    comment = data.get('comment')
    new_status = data.get('new_status')

    if not all([lecturer_id, comment, new_status]):
        return jsonify({'success': False, 'message': 'Missing required fields'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 1. 更新 submissions 表的状态
        update_query = "UPDATE submissions SET status = %s WHERE id = %s"
        cursor.execute(update_query, (new_status, submission_id))

        # 2. 在 feedback 表里插入一条新的反馈记录
        insert_query = """
            INSERT INTO feedback (submission_id, lecturer_user_id, comment)
            VALUES (%s, %s, %s)
        """
        cursor.execute(insert_query, (submission_id, lecturer_id, comment))

        conn.commit() # 提交这两个更改
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Feedback submitted successfully'})

    except Exception as e:
        print(f"An error occurred while submitting feedback: {e}")
        conn.rollback() # 如果出错，撤销所有更改
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第六个API接口：获取所有公告 (GET) ===
# =============================================================
@app.route('/api/announcements', methods=['GET'])
def get_announcements():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # 查询 announcements 表，并根据创建时间倒序排列，最新的在最前面
        query = """
            SELECT a.id, a.title, a.content, a.created_at, u.name as coordinator_name
            FROM announcements a
            JOIN users u ON a.coordinator_user_id = u.id
            ORDER BY a.created_at DESC
        """
        cursor.execute(query)
        announcements = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'announcements': announcements})

    except Exception as e:
        print(f"An error occurred while fetching announcements: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第七个API接口：协调员创建新公告 (POST) ===
# =============================================================
@app.route('/api/announcements', methods=['POST'])
def create_announcement():
    data = request.get_json()
    
    title = data.get('title')
    content = data.get('content')
    coordinator_id = data.get('coordinator_id') # 之后会从session获取

    if not all([title, content, coordinator_id]):
        return jsonify({'success': False, 'message': 'Title, content, and coordinator ID are required'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = "INSERT INTO announcements (title, content, coordinator_user_id) VALUES (%s, %s, %s)"
        cursor.execute(query, (title, content, coordinator_id))
        
        conn.commit()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Announcement created successfully'}), 201 # 201 表示“已创建”

    except Exception as e:
        print(f"An error occurred while creating announcement: {e}")
        conn.rollback()
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === MILESTONES API - 为“独立记事本”功能全新设计 ===
# =============================================================

# API 1: 获取某个讲师创建的所有里程碑表单列表
@app.route('/api/milestone-forms/<int:lecturer_id>', methods=['GET'])
def get_milestone_forms(lecturer_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 查询 milestone_forms 表，获取该讲师创建的所有表单
        query = "SELECT * FROM milestone_forms WHERE lecturer_user_id = %s"
        cursor.execute(query, (lecturer_id,))
        forms = cursor.fetchall()
        
        # (高级功能) 为每个表单计算进度
        for form in forms:
            query_progress = "SELECT COUNT(*) as approved_count FROM milestone_entries WHERE form_id = %s AND status = 'approved'"
            cursor.execute(query_progress, (form['id'],))
            progress = cursor.fetchone()
            form['progress'] = f"{progress['approved_count']} / 8"
            form['progress_percent'] = (progress['approved_count'] / 8) * 100

        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'forms': forms})

    except Exception as e:
        print(f"Error fetching milestone forms: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500


# API 2: 获取某一份表单的详细信息 (包括所有8个里程碑条目)
@app.route('/api/milestone-form/<int:form_id>', methods=['GET'])
def get_milestone_form_details(form_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 1. 获取表单的基本信息
        cursor.execute("SELECT * FROM milestone_forms WHERE id = %s", (form_id,))
        form_details = cursor.fetchone()

        if not form_details:
            return jsonify({'success': False, 'message': 'Form not found'}), 404

        # 2. 获取该表单对应的所有8个里程碑条目
        cursor.execute("SELECT * FROM milestone_entries WHERE form_id = %s ORDER BY milestone_number ASC", (form_id,))
        entries = cursor.fetchall()

        # 把条目信息整合到结果里
        form_details['entries'] = entries
        
        cursor.close()
        conn.close()

        return jsonify({'success': True, 'form': form_details})

    except Exception as e:
        print(f"Error fetching form details: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500


# API 3: 创建或更新一份里程碑表单 (核心“写”操作)
@app.route('/api/milestone-form', methods=['POST'])
@app.route('/api/milestone-form/<int:form_id>', methods=['PUT'])
def save_milestone_form(form_id=None):
    data = request.get_json()
    
    lecturer_id = data.get('lecturer_user_id')
    student_name = data.get('student_name')
    student_id_no = data.get('student_id_no')
    fyp_title = data.get('fyp_title')
    supervisor_name = data.get('supervisor_name')
    entries = data.get('entries')

    if not all([lecturer_id, student_name, fyp_title, entries]):
        return jsonify({'success': False, 'message': 'Missing required fields'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        if form_id is None: # 这是创建新表单 (POST)，这部分逻辑是正确的
            # 1. 在主表 `milestone_forms` 里插入新记录
            query_form = "INSERT INTO milestone_forms (lecturer_user_id, student_name, student_id_no, fyp_title, supervisor_name) VALUES (%s, %s, %s, %s, %s)"
            cursor.execute(query_form, (lecturer_id, student_name, student_id_no, fyp_title, supervisor_name))
            new_form_id = cursor.lastrowid

            # 2. 在条目表 `milestone_entries` 里插入8条初始记录
            query_entries = "INSERT INTO milestone_entries (form_id, milestone_number, score, status) VALUES (%s, %s, %s, %s)"
            for entry in entries:
                # 确保 score 是整数或 None
                score = int(entry['score']) if entry.get('score') not in [None, ''] else None
                cursor.execute(query_entries, (new_form_id, entry['milestone_number'], score, entry['status']))
            
            message = "Milestone form created successfully"

        else: # 这是更新现有表单 (PUT)，我们需要修复这里的逻辑
            # 1. 更新主表 `milestone_forms` 的基本信息
            query_form = "UPDATE milestone_forms SET student_name = %s, student_id_no = %s, fyp_title = %s, supervisor_name = %s WHERE id = %s"
            cursor.execute(query_form, (student_name, student_id_no, fyp_title, supervisor_name, form_id))

            # --- !!! 关键修复: 逐一更新条目表 `milestone_entries` 里的每一条记录 !!! ---
            query_entries = "UPDATE milestone_entries SET score = %s, status = %s WHERE form_id = %s AND milestone_number = %s"
            for entry in entries:
                # 同样，确保 score 是整数或 None
                score = int(entry['score']) if entry.get('score') not in [None, ''] else None
                cursor.execute(query_entries, (score, entry['status'], form_id, entry['milestone_number']))
            
            message = "Milestone form updated successfully"

        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'message': message})

    except Exception as e:
        print(f"Error saving milestone form: {e}")
        # conn.rollback() # 在实际生产环境中，回滚很重要
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === 第八个API接口：获取某个学生的所有反馈记录 ===
# =============================================================
@app.route('/api/feedback/student/<int:student_id>', methods=['GET'])
def get_student_feedback(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 我们需要JOIN feedback表, submissions表, 和 users表(讲师)
        # 来获取到所有需要的信息
        query = """
            SELECT 
                f.id,
                f.comment,
                f.created_at,
                u.name AS lecturer_name
            FROM feedback f
            JOIN submissions s ON f.submission_id = s.id
            JOIN users u ON f.lecturer_user_id = u.id
            WHERE s.student_user_id = %s
            ORDER BY f.created_at DESC
        """
        
        cursor.execute(query, (student_id,))
        feedback_list = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'feedback': feedback_list})

    except Exception as e:
        print(f"An error occurred while fetching feedback: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === 第九个API接口：更新一条已存在的公告 (PUT) ===
# =============================================================
@app.route('/api/announcements/<int:announcement_id>', methods=['PUT'])
def update_announcement(announcement_id):
    data = request.get_json()
    title = data.get('title')
    content = data.get('content')

    if not title or not content:
        return jsonify({'success': False, 'message': 'Title and content cannot be empty'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = "UPDATE announcements SET title = %s, content = %s WHERE id = %s"
        cursor.execute(query, (title, content, announcement_id))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Announcement updated successfully'})

    except Exception as e:
        print(f"An error occurred while updating announcement: {e}")
        conn.rollback()
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500

# =============================================================
# === 第十个API接口：删除一条公告 (DELETE) ===
# =============================================================
@app.route('/api/announcements/<int:announcement_id>', methods=['DELETE'])
def delete_announcement(announcement_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = "DELETE FROM announcements WHERE id = %s"
        cursor.execute(query, (announcement_id,))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Announcement deleted successfully'})

    except Exception as e:
        print(f"An error occurred while deleting announcement: {e}")
        conn.rollback()
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =================================================================
# === API for Coordinator: Get Supervisor Quota Overview (动态计算) ===
# =================================================================
@app.route('/api/supervisors/quotas', methods=['GET'])
def get_supervisor_quotas():
    # (之后我们会在这里加上权限验证，确保只有协调员能访问)
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 1. 首先，从 users 表获取所有讲师 (lecturers) 的列表
        query_lecturers = "SELECT id, name FROM users WHERE role = 'lecturer'"
        cursor.execute(query_lecturers)
        lecturers = cursor.fetchall()
        
        # 准备一个列表，用来存放最终的结果
        quota_overview = []

        # 2. 遍历每一个讲师，为他们分别查询配额和已分配数量
        for lecturer in lecturers:
            lecturer_id = lecturer['id']
            
            # 2a. 查询这位讲师的总配额 (Total Quota)
            query_quota = "SELECT quota_total FROM supervisor_quotas WHERE lecturer_user_id = %s"
            cursor.execute(query_quota, (lecturer_id,))
            quota_data = cursor.fetchone()
            total_quota = quota_data['quota_total'] if quota_data else 0 # 如果没设置，默认为0

            # 2b. 查询这位讲师已分配的学生数量 (Currently Assigned)
            query_assigned = "SELECT COUNT(*) as assigned_count FROM submissions WHERE supervisor_user_id = %s"
            cursor.execute(query_assigned, (lecturer_id,))
            assigned_data = cursor.fetchone()
            assigned_count = assigned_data['assigned_count'] if assigned_data else 0

            # 2c. 计算剩余名额 (Available)
            available_quota = total_quota - assigned_count

            # 3. 把这位讲师的所有信息整合到一个字典里
            lecturer_info = {
                'id': lecturer_id,
                'name': lecturer['name'],
                'total_quota': total_quota,
                'assigned_count': assigned_count,
                'available_quota': available_quota
            }
            # 4. 把这个字典添加到我们的结果列表里
            quota_overview.append(lecturer_info)

        cursor.close()
        conn.close()
        
        # 5. 返回包含所有讲师配额信息的成功响应
        return jsonify({'success': True, 'quotas': quota_overview})

    except Exception as e:
        print(f"An error occurred while fetching supervisor quotas: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === API for Coordinator: Update a Supervisor's Quota (PUT) ===
# =============================================================
@app.route('/api/supervisors/quota/<int:lecturer_id>', methods=['PUT'])
def update_supervisor_quota(lecturer_id):
    data = request.get_json()
    new_quota = data.get('quota_total')

    # 基本的验证
    if new_quota is None or not isinstance(new_quota, int) or new_quota < 0:
        return jsonify({'success': False, 'message': 'Invalid quota value provided'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 使用 UPDATE 语句来修改数据库里的值
        query = "UPDATE supervisor_quotas SET quota_total = %s WHERE lecturer_user_id = %s"
        cursor.execute(query, (new_quota, lecturer_id))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        # 检查是否真的更新了某一行
        if cursor.rowcount > 0:
            return jsonify({'success': True, 'message': 'Quota updated successfully'})
        else:
            return jsonify({'success': False, 'message': 'Supervisor not found or quota unchanged'}), 404

    except Exception as e:
        print(f"An error occurred while updating quota: {e}")
        conn.rollback()
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === API for Coordinator: Get Overall Project Summary (统计) ===
# =============================================================
@app.route('/api/overview/summary', methods=['GET'])
def get_overview_summary():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # --- 1. 统计总学生数 (保持不变) ---
        cursor.execute("SELECT COUNT(*) as total FROM users WHERE role = 'student'")
        total_students = cursor.fetchone()['total']

        # --- 2. 统计总导师数 (保持不变) ---
        cursor.execute("SELECT COUNT(*) as total FROM users WHERE role = 'lecturer'")
        total_supervisors = cursor.fetchone()['total']

        # --- 3. 统计已提交项目数 (保持不变) ---
        cursor.execute("SELECT COUNT(*) as total FROM submissions")
        projects_submitted = cursor.fetchone()['total']
        
        # --- 4. 统计各种状态的项目数 (保持不变) ---
        cursor.execute("SELECT COUNT(*) as total FROM submissions WHERE status = 'submitted'")
        pending_reviews = cursor.fetchone()['total']
        cursor.execute("SELECT COUNT(*) as total FROM submissions WHERE status = 'revision'")
        needs_revision = cursor.fetchone()['total']
        cursor.execute("SELECT COUNT(*) as total FROM submissions WHERE status = 'approved'")
        approved_projects = cursor.fetchone()['total']

        # --- !!! 5. 核心修改: 计算可用导师数 !!! ---
        
        # 5a. 首先，获取所有讲师的列表
        cursor.execute("SELECT id FROM users WHERE role = 'lecturer'")
        lecturers = cursor.fetchall()
        
        available_supervisors_count = 0
        
        # 5b. 遍历每一个讲师，检查他们的配额情况
        for lecturer in lecturers:
            lecturer_id = lecturer['id']
            
            # 查询总配额
            cursor.execute("SELECT quota_total FROM supervisor_quotas WHERE lecturer_user_id = %s", (lecturer_id,))
            quota_data = cursor.fetchone()
            total_quota = quota_data['quota_total'] if quota_data else 0
            
            # 查询已分配数量
            cursor.execute("SELECT COUNT(*) as assigned_count FROM submissions WHERE supervisor_user_id = %s", (lecturer_id,))
            assigned_data = cursor.fetchone()
            assigned_count = assigned_data['assigned_count'] if assigned_data else 0
            
            # 如果总配额 > 已分配数量，那么这位导师就是“可用的”
            if total_quota > assigned_count:
                available_supervisors_count += 1 # 计数器加一

        cursor.close()
        conn.close()
        
        # --- 6. 把所有统计结果打包 (已更新) ---
        summary_data = {
            'total_students': total_students,
            'total_supervisors': total_supervisors,
            'projects_submitted': projects_submitted,
            'pending_reviews': pending_reviews,
            'needs_revision': needs_revision,
            'approved_projects': approved_projects,
            'available_supervisors': available_supervisors_count # 添加新数据
        }
        
        return jsonify({'success': True, 'summary': summary_data})

    except Exception as e:
        print(f"An error occurred while getting summary: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === API for Student: Get data for the main dashboard ===
# =============================================================
@app.route('/api/dashboard/student/<int:student_id>', methods=['GET'])
def get_student_dashboard_data(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 1. 查询该学生的最新提交项状态
        # 我们按创建时间倒序，只取最新的一条
        query_submission = """
            SELECT status 
            FROM submissions 
            WHERE student_user_id = %s 
            ORDER BY created_at DESC 
            LIMIT 1
        """
        cursor.execute(query_submission, (student_id,))
        latest_submission = cursor.fetchone()
        submission_status = latest_submission['status'] if latest_submission else "Not Submitted"

        # 2. 查询该学生的未读反馈数量
        # 我们需要在 feedback 表里增加一个 is_read 字段来记录是否已读
        # (假设我们已经加了)
        query_feedback = """
            SELECT COUNT(*) as unread_count
            FROM feedback f
            JOIN submissions s ON f.submission_id = s.id
            WHERE s.student_user_id = %s AND f.is_read = 0
        """
        cursor.execute(query_feedback, (student_id,))
        feedback_data = cursor.fetchone()
        unread_feedback_count = feedback_data['unread_count'] if feedback_data else 0
        
        cursor.close()
        conn.close()
        
        dashboard_data = {
            'submission_status': submission_status,
            'unread_feedback_count': unread_feedback_count
        }
        
        return jsonify({'success': True, 'data': dashboard_data})

    except Exception as e:
        print(f"An error occurred while getting student dashboard data: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500
    
# =============================================================
# === API for Lecturer: Get ALL submissions for conflict check ===
# =============================================================
@app.route('/api/submissions/all', methods=['GET'])
def get_all_submissions():
    # (之后我们会在这里加上权限验证，确保只有讲师和协调员能访问)
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 这个查询和之前几乎一样，但它没有 WHERE supervisor_user_id = %s 的限制
        query = """
            SELECT 
                id, 
                student_name, 
                proposed_project_title, 
                created_at, 
                status 
            FROM submissions
            ORDER BY created_at DESC
        """
        
        cursor.execute(query)
        all_submissions = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'submissions': all_submissions})

    except Exception as e:
        print(f"An error occurred while fetching all submissions: {e}")
        return jsonify({'success': False, 'message': 'An internal server error occurred'}), 500


# 测试路由
@app.route('/')
def hello_world():
    return 'Hello, World! Your FYP Hub backend server is running!'

# 启动服务器
if __name__ == '__main__':
    app.run(debug=True)