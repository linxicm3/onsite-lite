#!/usr/bin/env python3

import asyncio
import json
import os
import re
import sys
import time
import random
import string
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
import pytz

import mysql.connector
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import Tool, TextContent

# Set timezone to AEDT (Australian Eastern Daylight Time)
AEDT = pytz.timezone('Australia/Sydney')


def now_aedt() -> datetime:
    """Get current datetime in AEDT timezone."""
    return datetime.now(AEDT)


def convert_db_time_to_aedt(db_time):
    """Convert database time (stored as UTC naive datetime) to AEDT timezone for display."""
    if db_time is None:
        return None
    
    # If it's a string, parse it first
    if isinstance(db_time, str):
        db_time = datetime.fromisoformat(db_time)
    
    # Database stores naive datetime in UTC, so localize it as UTC first
    if db_time.tzinfo is None:
        db_time = pytz.UTC.localize(db_time)
    
    # Convert to AEDT for display
    return db_time.astimezone(AEDT)


# Utility functions
def validate_phone_number(phone: str) -> str:
    """
    Validate and clean phone number format.
    Strips non-numeric characters and validates 10-digit format.
    """
    if not phone:
        raise ValueError("Phone number is required")
    
    # Strip all non-numeric characters
    cleaned_phone = re.sub(r'\D', '', phone)
    
    if len(cleaned_phone) != 10:
        raise ValueError("Phone number must be 10 digits")
    
    return cleaned_phone


def parse_time_input(time_input: str) -> datetime:
    """
    Parse time input supporting both ISO datetime and HH:MM formats.
    Returns datetime object for the expected checkout time.
    """
    if not time_input:
        raise ValueError("Time input is required")
    
    # Try ISO datetime format first
    try:
        return datetime.fromisoformat(time_input.replace('Z', '+00:00'))
    except ValueError:
        pass
    
    # Try HH:MM format (assume today's date)
    try:
        time_match = re.match(r'^(\d{1,2}):(\d{2})$', time_input.strip())
        if time_match:
            hour = int(time_match.group(1))
            minute = int(time_match.group(2))
            
            if hour > 23 or minute > 59:
                raise ValueError("Invalid time format: hour must be 0-23, minute must be 0-59")
            
            # Create AEDT datetime for the specified time
            now_aedt_time = now_aedt()
            
            # Create naive datetime with the input time (this is AEDT time)
            aedt_naive_time = datetime.combine(now_aedt_time.date(), datetime.min.time().replace(hour=hour, minute=minute))
            
            # If the time is in the past today, assume it's for tomorrow
            if aedt_naive_time.time() <= now_aedt_time.time():
                aedt_naive_time += timedelta(days=1)
            
            # Database stores times in AEDT, so return AEDT time as-is
            return aedt_naive_time
    except (ValueError, AttributeError):
        pass
    
    raise ValueError("Invalid time format. Use ISO datetime (YYYY-MM-DDTHH:MM:SS) or HH:MM format")


def generate_checkin_id() -> str:
    """
    Generate a CUID-like ID for check-in records.
    Format: c{timestamp}{random_string}
    """
    # Use current timestamp (last 10 digits for brevity)
    timestamp = str(int(time.time() * 1000))[-10:]
    
    # Generate random string
    random_part = ''.join(random.choices(string.ascii_lowercase + string.digits, k=15))
    
    return f"c{timestamp}{random_part}"


def sanitize_input(value: str) -> str:
    """
    Sanitize input to prevent SQL injection.
    Basic sanitization for string inputs.
    """
    if not isinstance(value, str):
        return str(value)
    
    # Remove potentially dangerous characters
    sanitized = re.sub(r'[;\'"\\]', '', value)
    return sanitized.strip()


def validate_checkout_time_not_past(checkout_time: datetime) -> None:
    """
    Validate that checkout time is not in the past.
    Note: checkout_time is in AEDT (same as database), compare with current AEDT
    """
    # Both times are in AEDT, direct comparison
    current_aedt_naive = now_aedt().replace(tzinfo=None)
    
    if checkout_time <= current_aedt_naive:
        raise ValueError("Checkout time cannot be in the past")


# Database connection
def get_db_connection():
    conn = mysql.connector.connect(
        host=os.getenv('DB_HOST', '127.0.0.1'),
        port=int(os.getenv('DB_PORT', '33060')),
        database=os.getenv('DB_NAME', 'site_checkin_dev'),
        user=os.getenv('DB_USER', 'root'),
        password=os.getenv('DB_PASSWORD', 'temp123!'),
        autocommit=True
    )
    
    # Database timezone is AEDT (SYSTEM), work with it as-is
    return conn


# Create MCP server
app = Server("site-checkin")


@app.list_tools()
async def list_tools() -> List[Tool]:
    """List available tools."""
    return [
        Tool(
            name="get_contractor_by_phone",
            description="Get contractor details and recent check-ins by phone number",
            inputSchema={
                "type": "object",
                "properties": {
                    "phone": {
                        "type": "string",
                        "description": "Contractor phone number to look up"
                    }
                },
                "required": ["phone"]
            }
        ),
        Tool(
            name="contractor_login",
            description="Login a contractor using their phone number",
            inputSchema={
                "type": "object",
                "properties": {
                    "phone": {
                        "type": "string",
                        "description": "Contractor phone number (10 digits)"
                    },
                    "name": {
                        "type": "string",
                        "description": "Contractor name (optional, will update if provided)"
                    }
                },
                "required": ["phone"]
            }
        ),
        Tool(
            name="get_sites",
            description="Get all sites in the system",
            inputSchema={
                "type": "object",
                "properties": {}
            }
        ),
        Tool(
            name="test_connection",
            description="Test if MCP connection is working",
            inputSchema={
                "type": "object",
                "properties": {}
            }
        ),
        Tool(
            name="contractor_checkin",
            description="Check in a contractor to a site",
            inputSchema={
                "type": "object",
                "properties": {
                    "phone": {
                        "type": "string",
                        "description": "Contractor phone number"
                    },
                    "name": {
                        "type": "string",
                        "description": "Contractor name"
                    },
                    "siteId": {
                        "type": "string", 
                        "description": "Site ID to check in to"
                    },
                    "expectedCheckoutTime": {
                        "type": "string",
                        "description": "Expected checkout time (ISO format or HH:MM)"
                    },
                    "reason": {
                        "type": "string",
                        "description": "Reason for the visit"
                    }
                },
                "required": ["phone", "name", "siteId", "expectedCheckoutTime", "reason"]
            }
        ),
        Tool(
            name="update_expected_checkout",
            description="Update the expected checkout time for an active check-in",
            inputSchema={
                "type": "object",
                "properties": {
                    "phone": {
                        "type": "string",
                        "description": "Contractor phone number"
                    },
                    "expectedCheckoutTime": {
                        "type": "string",
                        "description": "New expected checkout time (ISO format or HH:MM)"
                    }
                },
                "required": ["phone", "expectedCheckoutTime"]
            }
        ),
        Tool(
            name="contractor_checkout",
            description="Check out a contractor from their current site",
            inputSchema={
                "type": "object",
                "properties": {
                    "phone": {
                        "type": "string",
                        "description": "Contractor phone number"
                    },
                    "checkoutTime": {
                        "type": "string",
                        "description": "Checkout time (ISO format or HH:MM). If not provided, uses current time"
                    }
                },
                "required": ["phone"]
            }
        ),
        Tool(
            name="get_timezone_info",
            description="Get current timezone information for AEDT",
            inputSchema={
                "type": "object",
                "properties": {}
            }
        )

    ]


@app.call_tool()
async def call_tool(name: str, arguments: Dict[str, Any]) -> List[TextContent]:
    """Handle tool calls."""
    
    if name == "test_connection":
        return [
            TextContent(
                type="text",
                text=json.dumps({
                    "success": True,
                    "message": "MCP connection is working via uvx!",
                    "timestamp": now_aedt().isoformat(),
                    "server": "Python MCP Server"
                }, indent=2)
            )
        ]
    
    elif name == "get_contractor_by_phone":
        try:
            phone = validate_phone_number(arguments.get("phone", ""))
        except ValueError as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": str(e)
                    }, indent=2)
                )
            ]
        
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            # Get contractor info
            cursor.execute(
                "SELECT * FROM contractors WHERE phone = %s", 
                (phone,)
            )
            contractor = cursor.fetchone()
            
            if not contractor:
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({
                            "error": "Contractor not found",
                            "phone": phone
                        }, indent=2)
                    )
                ]
            
            # Get recent check-ins
            cursor.execute("""
                SELECT c.*, s.name as site_name, s.address as site_address
                FROM checkins c 
                JOIN sites s ON c.siteId = s.id 
                WHERE c.contractorId = %s 
                ORDER BY c.checkinTime DESC 
                LIMIT 5
            """, (contractor['id'],))
            
            checkins = cursor.fetchall()
            
            # Find active check-in
            active_checkin = None
            for checkin in checkins:
                if checkin['status'] == 'checked_in':
                    active_checkin = checkin
                    break
            
            result = {
                "contractor": contractor,
                "activeCheckin": active_checkin,
                "recentCheckins": checkins,
                "hasActiveCheckin": active_checkin is not None
            }
            
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps(result, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": f"Database error: {str(e)}"
                    }, indent=2)
                )
            ]    

    elif name == "contractor_login":
        try:
            phone = validate_phone_number(arguments.get("phone", ""))
            contractor_name = sanitize_input(arguments.get("name", "")) if arguments.get("name") else None
        except ValueError as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": str(e)
                    }, indent=2)
                )
            ]
        
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            # Find or create contractor
            cursor.execute(
                "SELECT * FROM contractors WHERE phone = %s", 
                (phone,)
            )
            contractor = cursor.fetchone()
            
            if not contractor:
                # Generate contractor ID using utility function
                contractor_id = generate_checkin_id()
                
                cursor.execute(
                    "INSERT INTO contractors (id, phone, name) VALUES (%s, %s, %s)",
                    (contractor_id, phone, contractor_name)
                )
                conn.commit()
                
                cursor.execute(
                    "SELECT * FROM contractors WHERE id = %s",
                    (contractor_id,)
                )
                contractor = cursor.fetchone()
            elif contractor_name and contractor['name'] != contractor_name:
                # Update contractor name if provided and different
                cursor.execute(
                    "UPDATE contractors SET name = %s WHERE id = %s",
                    (contractor_name, contractor['id'])
                )
                conn.commit()
                contractor['name'] = contractor_name
            
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "success": True,
                        "message": "Contractor logged in successfully",
                        "contractor": contractor
                    }, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            if conn:
                conn.rollback()
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": f"Database error: {str(e)}"
                    }, indent=2)
                )
            ]
    
    elif name == "get_sites":
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            cursor.execute("SELECT * FROM sites ORDER BY name ASC")
            sites = cursor.fetchall()
            
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps(sites, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": f"Database error: {str(e)}"
                    }, indent=2)
                )
            ]  
  
    elif name == "contractor_checkin":
        # Validate inputs
        try:
            phone = validate_phone_number(arguments.get("phone", ""))
            contractor_name = sanitize_input(arguments.get("name", ""))
            site_id = sanitize_input(arguments.get("siteId", ""))
            expected_checkout_str = arguments.get("expectedCheckoutTime", "")
            reason = sanitize_input(arguments.get("reason", ""))
            
            if not site_id:
                raise ValueError("Site ID is required")
            if not contractor_name:
                raise ValueError("Contractor name is required")
            if not reason:
                raise ValueError("Reason for visit is required")
            
            expected_checkout = parse_time_input(expected_checkout_str)
            validate_checkout_time_not_past(expected_checkout)
            
        except ValueError as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": str(e)
                    }, indent=2)
                )
            ]
        
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            # Verify site exists
            cursor.execute("SELECT * FROM sites WHERE id = %s", (site_id,))
            site = cursor.fetchone()
            
            if not site:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({
                            "error": "Site not found",
                            "siteId": site_id
                        }, indent=2)
                    )
                ]
            
            # Find or create contractor
            cursor.execute("SELECT * FROM contractors WHERE phone = %s", (phone,))
            contractor = cursor.fetchone()
            
            if not contractor:
                # Create new contractor
                contractor_id = generate_checkin_id()
                cursor.execute(
                    "INSERT INTO contractors (id, phone, name) VALUES (%s, %s, %s)",
                    (contractor_id, phone, contractor_name)
                )
                conn.commit()
                
                cursor.execute("SELECT * FROM contractors WHERE id = %s", (contractor_id,))
                contractor = cursor.fetchone()
            else:
                # Update contractor name if provided and different
                if contractor['name'] != contractor_name:
                    cursor.execute(
                        "UPDATE contractors SET name = %s WHERE id = %s",
                        (contractor_name, contractor['id'])
                    )
                    conn.commit()
                    contractor['name'] = contractor_name
            
            # Check for existing active check-in
            cursor.execute(
                "SELECT * FROM checkins WHERE contractorId = %s AND status = 'checked_in'",
                (contractor['id'],)
            )
            active_checkin = cursor.fetchone()
            
            if active_checkin:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({
                            "error": "Contractor is already checked in to another site",
                            "activeCheckinId": active_checkin['id'],
                            "activeSiteId": active_checkin['siteId']
                        }, indent=2)
                    )
                ]
            
            # Create new check-in record
            checkin_id = generate_checkin_id()
            
            # Explicitly insert check-in time using current AEDT time as naive datetime
            # Use the same approach as the working actualCheckoutTime
            current_checkin_time = now_aedt().replace(tzinfo=None)
            
            # expected_checkout is already in AEDT from parse_time_input
            cursor.execute("""
                INSERT INTO checkins (id, contractorId, siteId, checkinTime, expectedCheckoutTime, reason)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (checkin_id, contractor['id'], site_id, current_checkin_time, expected_checkout, reason))
            
            conn.commit()
            
            # Get the created check-in record with site details
            cursor.execute("""
                SELECT c.*, s.name as site_name, s.address as site_address
                FROM checkins c
                JOIN sites s ON c.siteId = s.id
                WHERE c.id = %s
            """, (checkin_id,))
            
            checkin_record = cursor.fetchone()
            
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "success": True,
                        "message": "Check-in successful",
                        "checkin": checkin_record,
                        "contractor": contractor,
                        "site": site
                    }, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "error": f"Database error: {str(e)}"
                    }, indent=2)
                )
            ]
    
    elif name == "update_expected_checkout":
        try:
            phone = validate_phone_number(arguments.get("phone", ""))
            expected_checkout_str = arguments.get("expectedCheckoutTime", "")
            expected_checkout = parse_time_input(expected_checkout_str)
            validate_checkout_time_not_past(expected_checkout)
        except ValueError as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({"error": str(e)}, indent=2)
                )
            ]
        
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            cursor.execute("SELECT * FROM contractors WHERE phone = %s", (phone,))
            contractor = cursor.fetchone()
            
            if not contractor:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({"error": "Contractor not found", "phone": phone}, indent=2)
                    )
                ]
            
            cursor.execute(
                "SELECT * FROM checkins WHERE contractorId = %s AND status = 'checked_in'",
                (contractor['id'],)
            )
            active_checkin = cursor.fetchone()
            
            if not active_checkin:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({"error": "No active check-in found for this contractor"}, indent=2)
                    )
                ]
            
            # expected_checkout is in local AEDT time from parse_time_input, store as naive datetime
            expected_checkout_naive = expected_checkout.replace(tzinfo=None) if expected_checkout.tzinfo else expected_checkout
            
            cursor.execute(
                "UPDATE checkins SET expectedCheckoutTime = %s WHERE id = %s",
                (expected_checkout_naive, active_checkin['id'])
            )
            conn.commit()
            
            cursor.execute("""
                SELECT c.*, s.name as site_name, s.address as site_address
                FROM checkins c
                JOIN sites s ON c.siteId = s.id
                WHERE c.id = %s
            """, (active_checkin['id'],))
            
            updated_checkin = cursor.fetchone()
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "success": True,
                        "message": "Expected checkout time updated successfully",
                        "checkin": updated_checkin,
                        "contractor": contractor
                    }, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({"error": f"Database error: {str(e)}"}, indent=2)
                )
            ]
    
    elif name == "contractor_checkout":
        try:
            phone = validate_phone_number(arguments.get("phone", ""))
            checkout_time_str = arguments.get("checkoutTime", "")
            
            # If no checkout time provided, use current time
            if checkout_time_str:
                checkout_time = parse_time_input(checkout_time_str)  # This returns AEDT time
            else:
                # Use current AEDT time as naive datetime (same approach as check-in)
                aedt_now = now_aedt()
                checkout_time = datetime(
                    aedt_now.year, aedt_now.month, aedt_now.day,
                    aedt_now.hour, aedt_now.minute, aedt_now.second, aedt_now.microsecond
                )
                
        except ValueError as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({"error": str(e)}, indent=2)
                )
            ]
        
        try:
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            
            # Find contractor
            cursor.execute("SELECT * FROM contractors WHERE phone = %s", (phone,))
            contractor = cursor.fetchone()
            
            if not contractor:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({"error": "Contractor not found", "phone": phone}, indent=2)
                    )
                ]
            
            # Find active check-in
            cursor.execute(
                "SELECT * FROM checkins WHERE contractorId = %s AND status = 'checked_in'",
                (contractor['id'],)
            )
            active_checkin = cursor.fetchone()
            
            if not active_checkin:
                cursor.close()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps({"error": "No active check-in found for this contractor"}, indent=2)
                    )
                ]
            
            # Update check-in to checked out
            # checkout_time is in local AEDT time, store as naive datetime
            checkout_time_naive = checkout_time.replace(tzinfo=None) if checkout_time.tzinfo else checkout_time
            
            cursor.execute("""
                UPDATE checkins 
                SET actualCheckoutTime = %s, status = 'checked_out' 
                WHERE id = %s
            """, (checkout_time_naive, active_checkin['id']))
            conn.commit()
            
            # Get updated check-in record with site details
            cursor.execute("""
                SELECT c.*, s.name as site_name, s.address as site_address
                FROM checkins c
                JOIN sites s ON c.siteId = s.id
                WHERE c.id = %s
            """, (active_checkin['id'],))
            
            updated_checkin = cursor.fetchone()
            cursor.close()
            conn.close()
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "success": True,
                        "message": "Checkout successful",
                        "checkin": updated_checkin,
                        "contractor": contractor,
                        "checkoutTime": checkout_time.isoformat()
                    }, indent=2, default=str)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({"error": f"Database error: {str(e)}"}, indent=2)
                )
            ]
    
    elif name == "get_timezone_info":
        try:
            current_time = now_aedt()
            utc_time = datetime.now(pytz.UTC)
            
            # Calculate offset
            offset = current_time.utcoffset()
            offset_hours = offset.total_seconds() / 3600
            
            # Determine if it's daylight saving time
            is_dst = current_time.dst() != timedelta(0)
            timezone_name = "AEDT" if is_dst else "AEST"
            
            return [
                TextContent(
                    type="text",
                    text=json.dumps({
                        "timezone": "Australia/Sydney",
                        "current_timezone_name": timezone_name,
                        "is_daylight_saving": is_dst,
                        "utc_offset_hours": offset_hours,
                        "current_time_aedt": current_time.isoformat(),
                        "current_time_utc": utc_time.isoformat(),
                        "formatted_time": current_time.strftime("%Y-%m-%d %H:%M:%S %Z")
                    }, indent=2)
                )
            ]
            
        except Exception as e:
            return [
                TextContent(
                    type="text",
                    text=json.dumps({"error": f"Timezone info error: {str(e)}"}, indent=2)
                )
            ]
    
    else:
        return [
            TextContent(
                type="text",
                text=json.dumps({
                    "error": f"Unknown tool: {name}"
                }, indent=2)
            )
        ]


async def run_server():
    """Run the MCP server."""
    async with stdio_server() as (read_stream, write_stream):
        await app.run(
            read_stream,
            write_stream,
            app.create_initialization_options()
        )


def main():
    """Main entry point for the MCP server."""
    asyncio.run(run_server())


if __name__ == "__main__":
    main()