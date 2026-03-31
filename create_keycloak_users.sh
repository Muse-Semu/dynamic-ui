#!/bin/bash

# Configuration
KC_URL="http://localhost:8081"
REALM="civil_case"
ADMIN_USER="admin"
ADMIN_PASS="admin"

echo "====================================="
echo "Provisioning Test Users in Keycloak"
echo "Realm: $REALM"
echo "URL: $KC_URL"
echo "====================================="

# 1. Get Admin Token
echo "[1/4] Getting Admin Token..."
TOKEN=$(curl -s -X POST "$KC_URL/realms/master/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=$ADMIN_USER" \
  -d "password=$ADMIN_PASS" \
  -d "grant_type=password" \
  -d "client_id=admin-cli" | grep -o '"access_token":"[^"]*' | grep -o '[^"]*$')

if [ -z "$TOKEN" ]; then
    echo "ERROR: Failed to get admin token. Make sure Keycloak is running at $KC_URL with admin/admin."
    exit 1
fi
echo "  -> Token Acquired."

# 2. Setup Role definitions synced with our Camunda flows
ROLES=("GROUP_JUDGES" "GROUP_REGISTRARS" "GROUP_LITIGANT" "GROUP_LAWYERS" "GROUP_BAILIFFS")

echo "[2/4] Initializing Domain Roles..."
for role in "${ROLES[@]}"; do
    curl -s -X POST "$KC_URL/admin/realms/$REALM/roles" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"name\":\"$role\"}" > /dev/null
    echo "  -> Role verified: $role"
done

# 3. Create helper function for fast User mapping
create_user() {
    local username=$1
    local password=$2
    local role=$3
    local fullname=$4

    echo "  -> Provisioning $username as [$role]..."
    
    # Create the User account
    curl -s -X POST "$KC_URL/admin/realms/$REALM/users" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"username\":\"$username\", \"enabled\":true, \"emailVerified\":true, \"firstName\":\"$fullname\", \"credentials\":[{\"type\":\"password\",\"value\":\"$password\",\"temporary\":false}]}" > /dev/null

    # Fetch their internal Keycloak ID
    USER_ID=$(curl -s -X GET "$KC_URL/admin/realms/$REALM/users?username=$username" \
      -H "Authorization: Bearer $TOKEN" | grep -o '"id":"[^"]*' | head -1 | grep -o '[^"]*$')

    if [ -n "$USER_ID" ] && [ -n "$role" ]; then
        # Fetch the exact Role JSON block to link
        ROLE_DETAILS=$(curl -s -X GET "$KC_URL/admin/realms/$REALM/roles/$role" \
          -H "Authorization: Bearer $TOKEN")
        
        # Apply mapping
        curl -s -X POST "$KC_URL/admin/realms/$REALM/users/$USER_ID/role-mappings/realm" \
          -H "Authorization: Bearer $TOKEN" \
          -H "Content-Type: application/json" \
          -d "[$ROLE_DETAILS]" > /dev/null
    fi
}

echo "[3/4] Creating UI Test Accounts..."
# username | password | role | firstName
create_user "admin_user" "admin" "GROUP_REGISTRARS" "Admin"
create_user "judge_abebe" "1234" "GROUP_JUDGES" "Hon. Abebe"
create_user "registrar_selam" "1234" "GROUP_REGISTRARS" "Registrar Selam"
create_user "litigant_dawit" "1234" "GROUP_LITIGANT" "Dawit (Citizen)"
create_user "lawyer_chaltu" "1234" "GROUP_LAWYERS" "Advocate Chaltu"
create_user "bailiff_birhanu" "1234" "GROUP_BAILIFFS" "Officer Birhanu"

echo "[4/4] Process Complete!"
echo "====================================="
echo "Test these users directly in the React UI login screen!"
echo "Passwords are mostly '1234' (admin_user uses 'admin')."
