from utils import get_conn

class UserModel:
    @staticmethod
    def get_by_username_and_password(username, password):
        """验证用户登录"""
        conn = get_conn()
        try:
            with conn.cursor() as cur:
                # 实际生产中应使用 password_hash 验证
                cur.execute("SELECT * FROM users WHERE username=%s AND password=%s", (username, password))
                return cur.fetchone()
        finally:
            conn.close()