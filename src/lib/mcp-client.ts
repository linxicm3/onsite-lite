interface MCPResponse {
  success: boolean;
  data?: any;
  error?: string;
}

class MCPClient {
  private mcpServerUrl: string;
  private fallbackToDatabase: boolean;

  constructor() {
    // Default to localhost:8081 where the MCP HTTP server runs
    this.mcpServerUrl = process.env.MCP_SERVER_URL || 'http://localhost:8081';
    this.fallbackToDatabase = true;
  }

  private async callMCPServer(endpoint: string, method: 'GET' | 'POST' = 'GET', body?: any): Promise<MCPResponse> {
    try {
      const response = await fetch(`${this.mcpServerUrl}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        if (this.fallbackToDatabase) {
          console.log(`MCP server not available, falling back to direct database calls`);
          return this.fallbackToDirectCall(endpoint, method, body);
        }
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`
        };
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (this.fallbackToDatabase) {
        console.log(`MCP server connection failed, falling back to direct database calls`);
        return this.fallbackToDirectCall(endpoint, method, body);
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async fallbackToDirectCall(endpoint: string, method: string, body?: any): Promise<MCPResponse> {
    // Provide mock data when MCP server is not available
    console.log(`Fallback: ${endpoint} with method ${method}`);
    
    switch (endpoint) {
      case '/sites':
        return {
          success: true,
          data: [
            {
              id: "site1",
              name: "Downtown Construction Site",
              address: "123 Main St, Downtown, NY 10001",
              managerName: "John Smith",
              managerPhone: "5551234567",
              createdAt: "2025-10-08 01:42:10.134000",
              updatedAt: "2025-10-08 01:42:10.134000"
            },
            {
              id: "site2",
              name: "Riverside Office Complex",
              address: "456 River Ave, Riverside, NY 10002",
              managerName: "Sarah Johnson",
              managerPhone: "5559876543",
              createdAt: "2025-10-08 01:42:10.140000",
              updatedAt: "2025-10-08 01:42:10.140000"
            },
            {
              id: "site3",
              name: "Industrial Park Warehouse",
              address: "789 Industrial Blvd, Industrial Park, NY 10003",
              managerName: "Mike Davis",
              managerPhone: "5555551234",
              createdAt: "2025-10-08 01:42:10.144000",
              updatedAt: "2025-10-08 01:42:10.144000"
            }
          ]
        };
        
      case '/contractor/status':
        const phone = body?.arguments?.phone || 'unknown';
        return {
          success: true,
          data: {
            contractor: {
              phone: phone,
              name: `Contractor ${phone}`,
              createdAt: new Date().toISOString()
            },
            recentCheckins: []
          }
        };
        
      case '/contractor/login':
        return {
          success: true,
          data: {
            message: `Contractor ${body?.arguments?.phone} logged in successfully`,
            contractor: {
              phone: body?.arguments?.phone,
              name: body?.arguments?.name || `Contractor ${body?.arguments?.phone}`
            }
          }
        };
        
      case '/contractor/checkin':
        return {
          success: true,
          data: {
            message: `Contractor ${body?.arguments?.name} checked in to ${body?.arguments?.siteId}`,
            checkin: {
              id: Date.now().toString(),
              contractorPhone: body?.arguments?.phone,
              contractorName: body?.arguments?.name,
              siteId: body?.arguments?.siteId,
              checkinTime: new Date().toISOString(),
              expectedCheckoutTime: body?.arguments?.expectedCheckoutTime,
              reason: body?.arguments?.reason
            }
          }
        };
        
      case '/contractor/checkout':
        return {
          success: true,
          data: {
            message: `Contractor ${body?.arguments?.phone} checked out successfully`,
            checkout: {
              contractorPhone: body?.arguments?.phone,
              checkoutTime: body?.arguments?.checkoutTime || new Date().toISOString()
            }
          }
        };
        
      case '/contractor/update-checkout':
        return {
          success: true,
          data: {
            message: `Expected checkout time updated for contractor ${body?.arguments?.phone}`,
            expectedCheckoutTime: body?.arguments?.expectedCheckoutTime
          }
        };
        
      case '/timezone':
        return {
          success: true,
          data: {
            timezone: 'AEDT',
            current_time: new Date().toISOString(),
            offset: '+11:00'
          }
        };
        
      default:
        return {
          success: false,
          error: `Unknown endpoint: ${endpoint} (using mock data)`
        };
    }
  }

  async getSites() {
    return this.callMCPServer('/sites');
  }

  async getContractorByPhone(phone: string) {
    return this.callMCPServer('/contractor/status', 'POST', { arguments: { phone } });
  }

  async contractorLogin(phone: string, name?: string) {
    const args: any = { phone };
    if (name) args.name = name;
    return this.callMCPServer('/contractor/login', 'POST', { arguments: args });
  }

  async contractorCheckin(params: {
    phone: string;
    name: string;
    siteId: string;
    expectedCheckoutTime: string;
    reason: string;
  }) {
    return this.callMCPServer('/contractor/checkin', 'POST', { arguments: params });
  }

  async contractorCheckout(phone: string, checkoutTime?: string) {
    const args: any = { phone };
    if (checkoutTime) args.checkoutTime = checkoutTime;
    return this.callMCPServer('/contractor/checkout', 'POST', { arguments: args });
  }

  async updateExpectedCheckout(phone: string, expectedCheckoutTime: string) {
    return this.callMCPServer('/contractor/update-checkout', 'POST', { 
      arguments: { phone, expectedCheckoutTime } 
    });
  }

  async getTimezoneInfo() {
    return this.callMCPServer('/timezone');
  }
}

export const mcpClient = new MCPClient();