import mysql.connector
import pandas as pd
import numpy as np
import subprocess
import os
from dotenv import load_dotenv
import sys
import time

load_dotenv()

DB_CONFIG = {
    'host': os.getenv('MYSQL_HOST', '127.0.0.1'),
    'user': os.getenv('MYSQL_USER', 'root'),
    'password': os.getenv('MYSQL_PASSWORD'),
    'database': os.getenv('MYSQL_DATABASE', 'jalsetu_db'),
    'port': 3306
}

DANGER_RIVER_LEVEL = 54.0  # In meters

def get_routing_binary():
    """Detects Windows .exe or Linux native binary automatically."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    win_exe = os.path.join(base_dir, "routing.exe")
    nix_bin = os.path.join(base_dir, "routing")
    
    if os.path.exists(win_exe):
        return win_exe
    elif os.path.exists(nix_bin):
        return nix_bin
    return "routing"

def analyze_and_route():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
    except Exception as err:
        print(f"⚠️ MySQL connection notice ({err}). Retrying in 4s...")
        return

    # 1. Fetch recent telemetry records using Pandas
    query = "SELECT node_id, sensor_type, recorded_value, timestamp FROM telemetry_logs ORDER BY timestamp DESC LIMIT 100"
    try:
        df = pd.read_sql(query, conn)
    except Exception as e:
        print(f"Error reading telemetry logs: {e}")
        conn.close()
        return

    if df.empty:
        print("Waiting for telemetry data streams...")
        conn.close()
        return

    river_df = df[df['sensor_type'] == 'river_level_meters']
    blocked_status = [0] * 5

    print("\n--- Processing Hydraulic Sensor Arrays ---")

    for node in range(1, 5):
        node_data = river_df[river_df['node_id'] == node]
        if not node_data.empty:
            recent_values = node_data.head(5)['recorded_value'].to_numpy()
            moving_avg = np.mean(recent_values)

            print(f"Node ID {node} | Rolling Mean Level: {moving_avg:.2f}m")

            is_blocked = bool(moving_avg > DANGER_RIVER_LEVEL)
            if is_blocked:
                blocked_status[node - 1] = 1

            try:
                update_cursor = conn.cursor()
                update_cursor.execute("UPDATE geo_nodes SET is_blocked = %s WHERE node_id = %s", (is_blocked, node))
                conn.commit()
                update_cursor.close()
            except Exception:
                pass

    conn.close()

    # 2. Call the high-performance C++ router engine
    binary_path = get_routing_binary()
    cmd = [binary_path, "0", "4"] + [str(status) for status in blocked_status]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, check=True)
        print("\n=== SYSTEM EVACUATION ROUTING METRICS ===")
        print(result.stdout.strip())
        print("===========================================\n")
    except Exception as e:
        print(f"Execution Error running C++ routing engine ({binary_path}): {e}")

if __name__ == "__main__":
    while True:
        analyze_and_route()
        time.sleep(4)