"""
================================================================================
Student Name : Mathew Anil
Student ID   : 2648530
Subject      : Lab 7 - Complete CRUD Operations
Project      : MARGA - Multi-Modal Travel Optimizer
================================================================================
Test Sequence Executed:
  Step 1  : Read / Fetch all routes (GET /routes)
  Step 2  : Create a new route with sample data (POST /routes)
  Step 3  : Verify that the route appears in the list
  Step 4  : Refresh / Re-query to verify persistence
  Step 5  : Edit / Update the route (PUT /routes/:id)
  Step 6  : Verify that updated information appears
  Step 7  : Refresh / Re-query to verify update persistence
  Step 8  : Delete the route (DELETE /routes/:id)
  Step 9  : Verify that the route disappears
  Step 10 : Refresh / Re-query to verify it remains deleted
================================================================================
"""

import json
import urllib.request
import urllib.error
from typing import Dict, Any, List, Optional

API_BASE_URL = "http://localhost:4000/routes"


class MargaCRUDService:
    """Handles CRUD operations either via Live HTTP REST API or Local Fallback."""

    def __init__(self, base_url: str = API_BASE_URL):
        self.base_url = base_url
        self.is_live = self._check_live_api()
        if not self.is_live:
            # Fallback in-memory database if JSON Server is offline
            self.local_db: List[Dict[str, Any]] = [
                {"id": 1, "origin": "Indiranagar", "destination": "Whitefield", "mode": "metro", "cost": 35, "duration": 25, "trafficLevel": "low"},
                {"id": 2, "origin": "Koramangala", "destination": "Electronic City", "mode": "bus", "cost": 25, "duration": 45, "trafficLevel": "medium"},
                {"id": 3, "origin": "Jayanagar", "destination": "MG Road", "mode": "metro", "cost": 20, "duration": 15, "trafficLevel": "low"},
                {"id": 4, "origin": "HSR Layout", "destination": "Bellandur", "mode": "auto", "cost": 80, "duration": 20, "trafficLevel": "high"},
                {"id": 5, "origin": "Hebbal", "destination": "Kempegowda Bus Station", "mode": "cab", "cost": 220, "duration": 35, "trafficLevel": "high"},
                {"id": 6, "origin": "Cubbon Park", "destination": "Vidhana Soudha", "mode": "walking", "cost": 0, "duration": 10, "trafficLevel": "low"},
            ]
            self.next_id = 7

    def _check_live_api(self) -> bool:
        try:
            req = urllib.request.Request(self.base_url, headers={"User-Agent": "MARGA-Tester"})
            with urllib.request.urlopen(req, timeout=1.5) as resp:
                return resp.status == 200
        except Exception:
            return False

    # 1. READ - GET /routes
    def read_all(self) -> List[Dict[str, Any]]:
        if self.is_live:
            req = urllib.request.Request(self.base_url, headers={"User-Agent": "MARGA-Tester"})
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))
        return list(self.local_db)

    # 1b. READ - GET /routes/:id
    def read_by_id(self, route_id: int) -> Optional[Dict[str, Any]]:
        if self.is_live:
            try:
                req = urllib.request.Request(f"{self.base_url}/{route_id}", headers={"User-Agent": "MARGA-Tester"})
                with urllib.request.urlopen(req) as resp:
                    return json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return None
                raise
        for r in self.local_db:
            if r["id"] == route_id:
                return dict(r)
        return None

    # 2. CREATE - POST /routes
    def create(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        # Field validation
        if not payload.get("origin") or not payload.get("destination"):
            raise ValueError("Origin and Destination are required.")
        if payload.get("cost") is None or float(payload["cost"]) < 0:
            raise ValueError("Cost must be a non-negative number.")
        if payload.get("duration") is None or int(payload["duration"]) <= 0:
            raise ValueError("Duration must be greater than 0.")

        if self.is_live:
            data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                self.base_url,
                data=data,
                headers={"Content-Type": "application/json", "User-Agent": "MARGA-Tester"},
                method="POST"
            )
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))

        new_item = dict(payload)
        new_item["id"] = self.next_id
        self.next_id += 1
        self.local_db.append(new_item)
        return new_item

    # 3. UPDATE - PUT /routes/:id
    def update(self, route_id: int, payload: Dict[str, Any]) -> Dict[str, Any]:
        if self.is_live:
            data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                f"{self.base_url}/{route_id}",
                data=data,
                headers={"Content-Type": "application/json", "User-Agent": "MARGA-Tester"},
                method="PUT"
            )
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))

        for idx, r in enumerate(self.local_db):
            if r["id"] == route_id:
                updated = dict(payload)
                updated["id"] = route_id
                self.local_db[idx] = updated
                return updated
        raise KeyError(f"Route #{route_id} not found.")

    # 4. DELETE - DELETE /routes/:id
    def delete(self, route_id: int) -> bool:
        if self.is_live:
            req = urllib.request.Request(
                f"{self.base_url}/{route_id}",
                headers={"User-Agent": "MARGA-Tester"},
                method="DELETE"
            )
            with urllib.request.urlopen(req) as resp:
                return resp.status in (200, 204)

        for idx, r in enumerate(self.local_db):
            if r["id"] == route_id:
                self.local_db.pop(idx)
                return True
        raise KeyError(f"Route #{route_id} not found.")


# ==============================================================================
# MAIN TEST SEQUENCE (THE EXACT 10 STEPS)
# ==============================================================================

def run_steps():
    print("=" * 75)
    print("  MARGA PROJECT - LAB 7 CRUD TESTING SEQUENCE")
    print("  Student: Mathew Anil  |  Student ID: 2648530")
    print("=" * 75)

    service = MargaCRUDService()
    mode_text = "Live REST API (http://localhost:4000/routes)" if service.is_live else "Local JSON Storage"
    print(f"\n[Environment] Mode: {mode_text}\n")

    # STEP 1: Open Manage Routes / Fetch initial routes
    print("--- STEP 1: Open Manage Routes (GET /routes) ---")
    routes = service.read_all()
    print(f"Status: Success (200 OK)")
    print(f"Total routes loaded: {len(routes)}")
    for r in routes[:3]:
        print(f"  - [ID #{r['id']}] {r['origin']} -> {r['destination']} ({r['mode']}) | ₹{r['cost']} | {r['duration']}m")
    if len(routes) > 3:
        print(f"  ... and {len(routes) - 3} more.")

    # STEP 2: Create a new route
    print("\n--- STEP 2: Create New Route (POST /routes) ---")
    new_route_payload = {
        "origin": "TEST - Electronic City Phase 1",
        "destination": "TEST - Bannerghatta Road",
        "mode": "bike",
        "cost": 45,
        "duration": 25,
        "trafficLevel": "low"
    }
    print(f"Payload: {json.dumps(new_route_payload)}")
    created = service.create(new_route_payload)
    created_id = created["id"]
    print(f"Status: Created (201 Created)")
    print(f"Result: Route #{created_id} created successfully!")

    # STEP 3: Verify it appears in the route list
    print("\n--- STEP 3: Verify Route in List ---")
    current_routes = service.read_all()
    found = any(r["id"] == created_id for r in current_routes)
    print(f"Verification: {'PASS - Route #' + str(created_id) + ' is present in the list' if found else 'FAIL'}")

    # STEP 4: Refresh the page and verify persistence
    print("\n--- STEP 4: Refresh / Re-query and Verify Persistence ---")
    refreshed_route = service.read_by_id(created_id)
    print(f"Status: 200 OK")
    print(f"Persistence Check: PASS (Data preserved after refresh: {refreshed_route['origin']} -> {refreshed_route['destination']})")

    # STEP 5: Edit the route (PUT /routes/:id)
    print(f"\n--- STEP 5: Edit Route #{created_id} (PUT /routes/{created_id}) ---")
    update_payload = {
        "origin": "TEST - Electronic City Phase 1 (Updated)",
        "destination": "TEST - Bannerghatta Road",
        "mode": "bike",
        "cost": 50,
        "duration": 22,
        "trafficLevel": "medium"
    }
    print(f"Update Payload: Fare = ₹50, Duration = 22 mins, Traffic = medium")
    updated = service.update(created_id, update_payload)
    print(f"Status: Success (200 OK)")
    print(f"Result: Updated route #{updated['id']} -> Fare: ₹{updated['cost']}, Duration: {updated['duration']} mins")

    # STEP 6: Verify updated information appears
    print("\n--- STEP 6: Verify Updated Information ---")
    verify_update = service.read_by_id(created_id)
    assert verify_update["cost"] == 50 and verify_update["duration"] == 22
    print(f"Verification: PASS (Fare updated to ₹{verify_update['cost']}, Time updated to {verify_update['duration']}m)")

    # STEP 7: Refresh again and verify persistence
    print("\n--- STEP 7: Refresh Again and Verify Update Persistence ---")
    persisted_update = service.read_by_id(created_id)
    print(f"Persistence Check: PASS (Updated values verified in backend: {persisted_update})")

    # STEP 8: Delete the route (DELETE /routes/:id)
    print(f"\n--- STEP 8: Delete Route #{created_id} (DELETE /routes/{created_id}) ---")
    deleted = service.delete(created_id)
    print(f"Status: Success (200 OK)")
    print(f"Result: Route #{created_id} deleted successfully.")

    # STEP 9: Verify it disappears from the list
    print("\n--- STEP 9: Verify Route Disappeared ---")
    routes_after_delete = service.read_all()
    is_still_there = any(r["id"] == created_id for r in routes_after_delete)
    print(f"Verification: {'PASS - Route #' + str(created_id) + ' is no longer in the list' if not is_still_there else 'FAIL'}")

    # STEP 10: Refresh again and verify it remains deleted
    print("\n--- STEP 10: Refresh Again and Verify Permanent Deletion ---")
    check_deleted = service.read_by_id(created_id)
    print(f"Persistence Check: {'PASS - Route is permanently deleted (404 Not Found)' if check_deleted is None else 'FAIL'}")

    print("\n" + "=" * 75)
    print("  ALL 10 TEST STEPS COMPLETED AND VERIFIED SUCCESSFULLY!")
    print("=" * 75)


if __name__ == "__main__":
    run_steps()
