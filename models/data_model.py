from utils import get_conn

class GDPModel:
    @staticmethod
    def get_all():
        try:
            conn = get_conn()
            with conn.cursor() as cursor:
                cursor.execute("SELECT city, lng, lat, gdp, notes FROM gdp_2024")
                rows = cursor.fetchall()
            conn.close()
            return rows
        except Exception as e:
            raise e

    @staticmethod
    def update_batch(items):
        try:
            conn = get_conn()
            with conn.cursor() as cursor:
                for item in items:
                    cursor.execute(
                        "UPDATE gdp_2024 SET gdp=%s, notes=%s WHERE city=%s", 
                        (item['gdp'], item.get('notes', ''), item['city'])
                    )
            conn.commit()
            conn.close()
            return True
        except Exception as e:
            raise e