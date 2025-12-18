#!/usr/bin/env node
/**
 * Deployment Verification Script
 *
 * Run this script after deployment to verify everything is working correctly.
 *
 * Usage: node scripts/verify-deployment.js https://your-app.vercel.app
 */

import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.production' });

const DEPLOYMENT_URL = process.argv[2];
if (!DEPLOYMENT_URL) {
  console.error('❌ Please provide deployment URL');
  console.log('\nUsage: node scripts/verify-deployment.js https://your-app.vercel.app');
  process.exit(1);
}

console.log(`\n🔍 Verifying deployment at: ${DEPLOYMENT_URL}\n`);

const endpoints = [
  { path: '/api/health', method: 'GET', description: 'Health check' },
  { path: '/api/test-db', method: 'GET', description: 'Database connection test' },
  // Add your endpoints here
  { path: '/api/users', method: 'GET', description: 'List users' },
  { path: '/api/posts', method: 'GET', description: 'List posts' }
];

async function testEndpoint(endpoint) {
  try {
    const url = `${DEPLOYMENT_URL}${endpoint.path}`;
    const response = await fetch(url, { method: endpoint.method });

    const status = response.status;
    const success = status >= 200 && status < 300;

    return {
      endpoint: endpoint.path,
      method: endpoint.method,
      status,
      success,
      description: endpoint.description
    };
  } catch (error) {
    return {
      endpoint: endpoint.path,
      method: endpoint.method,
      status: 'ERROR',
      success: false,
      error: error.message,
      description: endpoint.description
    };
  }
}

async function verifyDeployment() {
  console.log('📡 Testing API endpoints...\n');

  const results = [];
  for (const endpoint of endpoints) {
    const result = await testEndpoint(endpoint);
    results.push(result);

    const icon = result.success ? '✅' : '❌';
    const status = result.status === 'ERROR' ? 'ERROR' : result.status;
    console.log(`${icon} ${result.method} ${result.endpoint}`);
    console.log(`   Status: ${status}`);
    console.log(`   Description: ${result.description}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
    console.log('');
  }

  // Summary
  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;

  console.log('📊 Summary:');
  console.log(`   Passed: ${successCount}/${totalCount}`);

  if (successCount === totalCount) {
    console.log('\n🎉 All checks passed! Your deployment is successful.');
  } else {
    console.log('\n⚠️  Some checks failed. Please review the errors above.');
    console.log('\nCommon issues:');
    console.log('- API endpoints returning 500: Check server logs');
    console.log('- CORS errors: Ensure OPTIONS handlers are present');
    console.log('- Database errors: Verify DATABASE_URL is set correctly');
  }
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
  console.error('❌ This script requires Node.js 18+ or a fetch polyfill');
  console.log('   To install a fetch polyfill: npm install node-fetch');
  process.exit(1);
}

// Run verification
verifyDeployment();