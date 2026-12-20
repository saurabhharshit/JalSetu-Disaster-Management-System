import mysql.connector
import time
import random
import os
from dotenv import load_dotenv
from datetime import datetime
import socketio

# Initialize WebSocket Client
sio = socketio.Client()

def connect_socket():
    try:
        if not sio.connected:
            sio.connect('http://127.0.0.1:5000')
            print(">> Connected to JalSetu Express WebSocket Server!")
    except Exception as e:
        print(f">> WebSocket Connection Offline (Node server on port 5000): {e}")

connect_socket()

load_dotenv()

# Database Configuration (Fixed for local host execution)
DB_CONFIG = {
    'host': os.getenv('MYSQL_HOST', '127.0.0.1'),
    'user': os.getenv('MYSQL_USER', 'root'),
    'password': os.getenv('MYSQL_PASSWORD'),
    'database': os.getenv('MYSQL_DATABASE', 'jalsetu_db'),
    'port': 3306
}

# Fallback nodes if database is empty or MySQL is offline
FALLBACK_NODES = [
    (1, 'Dheng Bridge Gauge'),
    (2, 'Benibad Embankment Node'),
    (3, 'Jhanjharpur Kosi Basin Station'),
    (4, 'Baltara Danger Monitoring Zone'),
    (5, 'Darbhanga Central Camp')
]

CRISIS_MODE = True

def fetch_node_ids():
    """Retrieves all active geometric nodes with resilient fallback."""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor()
        cursor.execute("SELECT node_id, name FROM geo_nodes WHERE node_type != 'relief_camp'")
        nodes = cursor.fetchall()
        cursor.close()
        conn.close()
        return nodes if nodes else FALLBACK_NODES
    except Exception as err:
        print(f"⚠️ MySQL read notice ({err}). Using default regional nodes.")
        return FALLBACK_NODES

def generate_telemetry_reading(sensor_type):
    if sensor_type == 'rainfall_mm':
        return round(random.uniform(60.0, 120.0), 2) if CRISIS_MODE else round(random.uniform(0.0, 15.0), 2)
    elif sensor_type == 'river_level_meters':
        return round(random.uniform(48.0, 56.0), 2) if CRISIS_MODE else round(random.uniform(30.0, 42.0), 2)
    return 0.0

def run_simulator():
    nodes = fetch_node_ids()
    print("=========================================")
    print("  JALSETU SIMULATED TELEMETRY NETWORK   ")
    print(f"  CRISIS MODE ACTIVE: {CRISIS_MODE}    ")
    print("=========================================")
    print("Streaming live metric cycles into MySQL & WebSockets... Press Ctrl+C to abort.\n")

    while True:
        try:
            # Reconnect socket if dropped
            if not sio.connected:
                connect_socket()

            conn = None
            cursor = None
            try:
                conn = mysql.connector.connect(**DB_CONFIG)
                cursor = conn.cursor()
            except Exception:
                pass  # Gracefully broadcast over socket even if local SQL service is paused

            for node_id, node_name in nodes:
                for sensor in ['rainfall_mm', 'river_level_meters']:
                    val = generate_telemetry_reading(sensor)

                    # 1. Insert into MySQL if connected
                    if cursor:
                        try:
                            insert_query = """
                            INSERT INTO telemetry_logs (sensor_type, node_id, recorded_value)
                            VALUES (%s, %s, %s)
                            """
                            cursor.execute(insert_query, (sensor, node_id, val))
                        except Exception:
                            pass

                    print(f"[{datetime.now().strftime('%H:%M:%S')}] Sensor @ {node_name} | {sensor} -> {val}")

                    # 2. Emit River Levels Live to the React Dashboard via Socket.IO
                    if sensor == 'river_level_meters':
                        risk_status = "CRITICAL" if val > 53.0 else "ELEVATED" if val > 50.0 else "NORMAL"
                        payload = {
                            "node_id": node_id,
                            "value": val,
                            "risk": risk_status
                        }
                        if sio.connected:
                            try:
                                sio.emit('broadcast_telemetry_update', payload)
                            except Exception:
                                pass

            if conn and cursor:
                conn.commit()
                cursor.close()
                conn.close()

            time.sleep(4)

        except KeyboardInterrupt:
            print("\nTelemetry node streaming paused safely.")
            break
        except Exception as e:
            print(f"Loop cycle error: {e}")
            time.sleep(4)

if __name__ == "__main__":
    run_simulator()