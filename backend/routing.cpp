#include <iostream>
#include <vector>
#include <climits>
#include <algorithm>
#include <cstdlib>

using namespace std;

#define V 5

int minDistance(const vector<int>& dist, const vector<bool>& sptSet, const vector<bool>& blocked) {
    int min = INT_MAX, min_index = -1;

    for (int v = 0; v < V; v++) {
        if (!sptSet[v] && !blocked[v] && dist[v] <= min) {
            min = dist[v];
            min_index = v;
        }
    }
    return min_index;
}

void printPath(const vector<int>& parent, int j) {
    if (parent[j] == -1) {
        cout << j;
        return;
    }
    printPath(parent, parent[j]);
    cout << " -> " << j;
}

int main(int argc, char* argv[]) {
    // Usage: routing.exe <src> <dest> <b0> <b1> <b2> <b3> <b4>
    int src = 0;
    int dest = 4;
    vector<bool> blocked(V, false);

    if (argc >= 2) {
        src = atoi(argv[1]);
    }
    if (argc >= 3) {
        dest = atoi(argv[2]);
    }

    // Read dynamic blocked status passed from live telemetry query
    for (int i = 0; i < V; i++) {
        if (argc > 3 + i) {
            blocked[i] = (atoi(argv[3 + i]) == 1);
        }
    }

    // Graph matrix between Bihar infrastructure nodes:
    // 0: Dheng Bridge | 1: Benibad | 2: Jhanjharpur | 3: Baltara | 4: Darbhanga Central Camp
    int graph[V][V] = {
        {0, 4, 0, 8, 0},  // 0: Dheng Bridge
        {4, 0, 5, 0, 7},  // 1: Benibad
        {0, 5, 0, 6, 2},  // 2: Jhanjharpur
        {8, 0, 6, 0, 9},  // 3: Baltara
        {0, 7, 2, 9, 0}   // 4: Darbhanga Central Camp
    };

    // If start equals destination
    if (src == dest) {
        cout << "SAFE_ROUTE_FOUND | Total Distance Cost: 0 | Path Sequence: " << src << endl;
        return 0;
    }

    // If origin node itself is currently completely submerged
    if (blocked[src]) {
        cout << "CRITICAL_FAILURE: Origin node is completely inundated. Aerial/boat extraction required." << endl;
        return 0;
    }

    // If destination camp is blocked
    if (blocked[dest]) {
        cout << "CRITICAL_FAILURE: Evacuation camp access flooded. Rerouting to emergency staging." << endl;
        return 0;
    }

    vector<int> dist(V, INT_MAX);
    vector<bool> sptSet(V, false);
    vector<int> parent(V, -1);

    dist[src] = 0;

    for (int count = 0; count < V - 1; count++) {
        int u = minDistance(dist, sptSet, blocked);
        if (u == -1) break;

        sptSet[u] = true;

        for (int v = 0; v < V; v++) {
            if (!sptSet[v] && !blocked[v] && graph[u][v] && dist[u] != INT_MAX 
                && dist[u] + graph[u][v] < dist[v]) {
                dist[v] = dist[u] + graph[u][v];
                parent[v] = u;
            }
        }
    }

    if (dist[dest] == INT_MAX) {
        cout << "CRITICAL_FAILURE: No safe route available due to catastrophic flooding.";
    } else {
        cout << "SAFE_ROUTE_FOUND | Total Distance Cost: " << dist[dest] << " | Path Sequence: ";
        printPath(parent, dest);
        cout << endl;
    }

    return 0;
}
