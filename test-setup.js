#!/usr/bin/env node

const http = require('http');

async function testService(url, name) {
  return new Promise((resolve) => {
    const request = http.get(url, (res) => {
      console.log(`✅ ${name} is running (Status: ${res.statusCode})`);
      resolve(true);
    });
    
    request.on('error', (err) => {
      console.log(`❌ ${name} is not running: ${err.message}`);
      resolve(false);
    });
    
    request.setTimeout(2000, () => {
      console.log(`❌ ${name} timeout`);
      request.destroy();
      resolve(false);
    });
  });
}

async function testOllama() {
  return new Promise((resolve) => {
    // Try common models - adjust this list based on what you have
    const modelsToTry = ['qwen3:8b', 'phi4:14b', 'gpt-oss', 'llama3:8b'];
    const modelToTest = modelsToTry[0]; // Use the first one for testing
    
    const postData = JSON.stringify({
      model: modelToTest,
      messages: [{ role: 'user', content: 'Hello' }],
      stream: false
    });

    const options = {
      hostname: 'localhost',
      port: 11434,
      path: '/api/chat',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      console.log(`✅ Ollama with ${modelToTest} is running (Status: ${res.statusCode})`);
      resolve(true);
    });

    req.on('error', (err) => {
      console.log(`❌ Ollama is not running or ${modelToTest} model not available: ${err.message}`);
      resolve(false);
    });

    req.setTimeout(5000, () => {
      console.log(`❌ Ollama timeout`);
      req.destroy();
      resolve(false);
    });

    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('🔍 Testing Site Check-in Chat Setup...\n');

  const tests = [
    { url: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000', name: 'Next.js App' },
    { url: (process.env.MCP_SERVER_URL || 'http://localhost:8081') + '/health', name: 'MCP HTTP Server' },
  ];

  let allGood = true;
  const results = [];

  for (const test of tests) {
    const result = await testService(test.url, test.name);
    results.push(result);
    if (!result) allGood = false;
  }

  const ollamaResult = await testOllama();
  results.push(ollamaResult);
  if (!ollamaResult) allGood = false;

  console.log('\n' + '='.repeat(50));
  
  if (allGood) {
    console.log('🎉 All services are running! You can now use the chat interface at:');
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    console.log(`   ${baseUrl}/chat`);
  } else {
    console.log('⚠️  Some services are not running. Please check:');
    console.log('   1. Start Ollama: ollama serve');
    console.log('   2. Pull a model: ollama pull qwen3:8b (or gpt-oss, phi4:14b, etc.)');
    console.log('   3. Start MCP server: npm run mcp:server');
    console.log('   4. Start Next.js app: npm run dev');
    console.log('   Or use: npm run dev:full');
  }
}

main().catch(console.error);