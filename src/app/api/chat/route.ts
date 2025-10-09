import { NextRequest, NextResponse } from 'next/server';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatRequest {
  message: string;
  history: Message[];
  showThinking?: boolean;
}

// MCP function definitions for the AI
const MCP_FUNCTIONS = [
  {
    name: 'get_sites',
    description: 'Get all available sites in the system',
    parameters: {}
  },
  {
    name: 'get_contractor_by_phone',
    description: 'Get contractor details and recent check-ins by phone number',
    parameters: {
      phone: { type: 'string', description: 'Contractor phone number to look up' }
    }
  },
  {
    name: 'contractor_login',
    description: 'Login a contractor using their phone number',
    parameters: {
      phone: { type: 'string', description: 'Contractor phone number (10 digits)' },
      name: { type: 'string', description: 'Contractor name (optional, will update if provided)' }
    }
  },
  {
    name: 'contractor_checkin',
    description: 'Check in a contractor to a site',
    parameters: {
      phone: { type: 'string', description: 'Contractor phone number' },
      name: { type: 'string', description: 'Contractor name' },
      siteId: { type: 'string', description: 'Site ID to check in to' },
      expectedCheckoutTime: { type: 'string', description: 'Expected checkout time (ISO format or HH:MM)' },
      reason: { type: 'string', description: 'Reason for the visit' }
    }
  },
  {
    name: 'contractor_checkout',
    description: 'Check out a contractor from their current site',
    parameters: {
      phone: { type: 'string', description: 'Contractor phone number' },
      checkoutTime: { type: 'string', description: 'Checkout time (ISO format or HH:MM). If not provided, uses current time' }
    }
  },
  {
    name: 'update_expected_checkout',
    description: 'Update the expected checkout time for an active check-in',
    parameters: {
      phone: { type: 'string', description: 'Contractor phone number' },
      expectedCheckoutTime: { type: 'string', description: 'New expected checkout time (ISO format or HH:MM)' }
    }
  },
  {
    name: 'get_timezone_info',
    description: 'Get current timezone information for AEDT',
    parameters: {}
  }
];

function cleanThinkingProcess(text: string): string {
  let cleaned = text;
  
  // Remove content between <think> and </think> tags (Qwen specific)
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '');
  
  // Remove thinking process indicators in multiple languages
  const thinkingPatterns = [
    /^(思考|Thinking|Let me think|I need to think|Let me analyze)[\s\S]*?(?=\n\n|\n[A-Z])/gmi,
    /^\*?思考过程\*?:?[\s\S]*?(?=\n\n|\n[^*])/gmi,
    /^\*?Thought process\*?:?[\s\S]*?(?=\n\n|\n[^*])/gmi,
    /^(I need to|Let me|First,? I should|To answer this)[\s\S]*?(?=\n\n)/gmi,
    /^Analysis:[\s\S]*?(?=\n\n|\nAnswer:|\nResponse:)/gmi,
    /^Step \d+:[\s\S]*?(?=\n\n|\nFinal)/gmi
  ];
  
  thinkingPatterns.forEach(pattern => {
    cleaned = cleaned.replace(pattern, '');
  });
  
  // Clean up multiple newlines and trim
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();
  
  // If the response starts with common continuation words after filtering, clean those too
  const continuationPatterns = [
    /^(Now,?|So,?|Therefore,?|Based on this,?|Given this,?)\s*/i,
    /^(Answer:|Response:|Final answer:)\s*/i
  ];
  
  continuationPatterns.forEach(pattern => {
    cleaned = cleaned.replace(pattern, '');
  });
  
  return cleaned.trim();
}

function getOllamaModel(): string {
  // Check environment variable first
  if (process.env.OLLAMA_MODEL) {
    return process.env.OLLAMA_MODEL;
  }
  
  // Try to read from model file (set by Makefile)
  try {
    const fs = require('fs');
    const path = require('path');
    const modelFile = path.join(process.cwd(), '.ollama-model');
    if (fs.existsSync(modelFile)) {
      const model = fs.readFileSync(modelFile, 'utf8').trim();
      if (model) return model;
    }
  } catch (error) {
    console.log('Could not read model file, using default');
  }
  
  // Default fallback
  return 'qwen3:8b';
}

async function callOllama(messages: any[], modelName?: string, showThinking: boolean = false) {
  try {
    const actualModel = modelName || getOllamaModel();
    console.log(`Calling Ollama with model: ${actualModel}`);

    const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: actualModel,
        messages: messages,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 2048, // Ensure we get complete responses
          top_p: 0.9,
          repeat_penalty: 1.1,
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Ollama API error: ${response.status} - ${errorText}`);
      throw new Error(`Ollama API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Ollama response:', data);

    // Validate response structure
    if (!data || !data.message || typeof data.message.content !== 'string') {
      console.error('Invalid Ollama response structure:', data);
      throw new Error('Invalid response structure from Ollama');
    }

    let content = data.message.content.trim();

    // Clean thinking process from the response unless user wants to see it
    if (!showThinking) {
      content = cleanThinkingProcess(content);
    }
    
    // Check if response is empty after filtering
    if (!content || content.length < 1) {
      console.error('Empty response after filtering. Original:', data.message.content);
      return 'I apologize, but I received an empty response. Could you please try asking your question again?';
    }

    console.log('Ollama content:', showThinking ? '(with thinking)' : '(filtered)', content);
    return content;
  } catch (error) {
    console.error('Ollama API call failed:', error);
    throw error;
  }
}

async function executeMCPFunction(functionName: string, parameters: any) {
  try {
    switch (functionName) {
      case 'get_sites':
        const sitesResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/sites`);
        return await sitesResponse.json();

      case 'get_contractor_by_phone':
        const contractorResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/contractor/${parameters.phone}`);
        return await contractorResponse.json();

      case 'contractor_login':
        const loginResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/contractor/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parameters)
        });
        return await loginResponse.json();

      case 'contractor_checkin':
        const checkinResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/contractor/checkin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parameters)
        });
        return await checkinResponse.json();

      case 'contractor_checkout':
        const checkoutResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/contractor/checkout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parameters)
        });
        return await checkoutResponse.json();

      case 'update_expected_checkout':
        const updateResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/contractor/update-checkout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parameters)
        });
        return await updateResponse.json();

      case 'get_timezone_info':
        const timezoneResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/mcp/timezone`);
        return await timezoneResponse.json();

      default:
        throw new Error(`Unknown function: ${functionName}`);
    }
  } catch (error) {
    console.error(`Error executing MCP function ${functionName}:`, error);
    return { error: `Failed to execute ${functionName}: ${error}` };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { message, history, showThinking = false }: ChatRequest = await request.json();

    // Build conversation history for Ollama
    const ollamaMessages = [
      {
        role: 'system',
        content: `You are a helpful assistant for a site check-in management system. You can help users manage contractor check-ins, view site information, and perform various site management tasks.

Available functions:
${MCP_FUNCTIONS.map(f => `- ${f.name}: ${f.description}`).join('\n')}

When a user asks for information or wants to perform an action that requires these functions, respond with a function call in this format:
FUNCTION_CALL: function_name(parameter1="value1", parameter2="value2")

For example:
- If user asks "show me all sites", respond with: FUNCTION_CALL: get_sites()
- If user asks "check in John Doe with phone 1234567890 to site1 until 5pm for maintenance", respond with: FUNCTION_CALL: contractor_checkin(phone="1234567890", name="John Doe", siteId="site1", expectedCheckoutTime="17:00", reason="maintenance")

Always be helpful and provide clear explanations of what you're doing.`
      },
      ...history.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user',
        content: message
      }
    ];

    // Get response from Ollama
    let response = await callOllama(ollamaMessages, undefined, showThinking);

    // Check if the response contains a function call
    if (response.includes('FUNCTION_CALL:')) {
      const functionCallMatch = response.match(/FUNCTION_CALL:\s*(\w+)\((.*?)\)/);

      if (functionCallMatch) {
        const functionName = functionCallMatch[1];
        const parametersString = functionCallMatch[2];

        // Parse parameters
        const parameters: any = {};
        if (parametersString.trim()) {
          const paramMatches = parametersString.matchAll(/(\w+)="([^"]*)"/g);
          for (const match of paramMatches) {
            parameters[match[1]] = match[2];
          }
        }

        // Execute the MCP function
        const functionResult = await executeMCPFunction(functionName, parameters);

        // Get a natural language response from Ollama about the function result
        const followUpMessages = [
          ...ollamaMessages,
          {
            role: 'assistant',
            content: response
          },
          {
            role: 'user',
            content: `The function ${functionName} returned: ${JSON.stringify(functionResult, null, 2)}. Please provide a natural language response to the user based on this result.`
          }
        ];

        response = await callOllama(followUpMessages, undefined, showThinking);
      }
    }

    // Validate response before sending
    if (!response || typeof response !== 'string' || response.trim().length === 0) {
      console.error('Invalid or empty response:', response);
      response = 'I apologize, but I encountered an issue generating a response. Please try your question again.';
    }

    return NextResponse.json({ response: response.trim() });

  } catch (error) {
    console.error('Chat API error:', error);

    // Provide more specific error messages
    let errorMessage = 'I encountered an error processing your request. ';

    if (error instanceof Error) {
      if (error.message.includes('Ollama')) {
        errorMessage += 'There seems to be an issue with the AI model. Please make sure Ollama is running and try again.';
      } else if (error.message.includes('fetch')) {
        errorMessage += 'There was a network connectivity issue. Please check your connection and try again.';
      } else {
        errorMessage += 'Please try again in a moment.';
      }
    } else {
      errorMessage += 'Please try again in a moment.';
    }

    return NextResponse.json({ response: errorMessage });
  }
}