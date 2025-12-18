#!/usr/bin/env node
import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';

// 检查项目状态并提供建议
const status = {
  hasPackageJson: false,
  nextVersion: null,
  hasNeonDep: false,
  vercelLinked: false,
  hasEnvFile: false,
  hasDbUrl: false,
  hasDbTables: false,
  devServerRunning: false,
  buildPasses: false,
  isDeployed: false
};

// 检查函数
function checkPackageJson() {
  if (existsSync('package.json')) {
    status.hasPackageJson = true;
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    status.nextVersion = pkg.dependencies?.next || pkg.devDependencies?.next;
    status.hasNeonDep = !!(pkg.dependencies?.['@neondatabase/serverless']);
  }
}

function checkVercelLink() {
  try {
    execSync('vercel whoami', { stdio: 'pipe' });
    status.vercelLinked = existsSync('.vercel');
  } catch (e) {}
}

function checkEnvironment() {
  status.hasEnvFile = existsSync('.env.local') || existsSync('.env');
  if (status.hasEnvFile) {
    const envFile = existsSync('.env.local') ? '.env.local' : '.env';
    const content = readFileSync(envFile, 'utf8');
    status.hasDbUrl = content.includes('DATABASE_URL=') || content.includes('POSTGRES_URL=');
  }
}

function checkDatabase() {
  // 这里简化检查，实际使用时可以用 API 调用测试
  status.hasDbTables = existsSync('scripts/init-db.js');
}

function checkDevServer() {
  try {
    execSync('curl -s http://localhost:3000 > /dev/null', { stdio: 'pipe' });
    status.devServerRunning = true;
  } catch (e) {}
}

function checkBuild() {
  try {
    execSync('npm run build', { stdio: 'pipe' });
    status.buildPasses = true;
  } catch (e) {}
}

function checkDeployment() {
  try {
    const output = execSync('vercel ls --scope current', { encoding: 'utf8' });
    status.isDeployed = output.includes('Production');
  } catch (e) {}
}

// 主逻辑
function analyzeAndSuggest() {
  checkPackageJson();
  checkVercelLink();
  checkEnvironment();
  checkDatabase();
  checkDevServer();
  checkBuild();
  checkDeployment();

  // 输出状态和建议
  console.log('\n## 🔍 项目状态检查\n');

  // 状态概览
  console.log('### 📊 当前状态');
  console.log('- 📦 package.json:', status.hasPackageJson ? '✅' : '❌');
  if (status.nextVersion) {
    const versionStatus = status.nextVersion.startsWith('15.1') ? '⚠️' : '✅';
    console.log('- 🔢 Next.js 版本:', `${status.nextVersion} ${versionStatus}`);
  }
  console.log('- 🔗 Vercel 链接:', status.vercelLinked ? '✅' : '❌');
  console.log('- 🔧 环境变量:', status.hasEnvFile ? '✅' : '❌');
  console.log('- 💾 数据库配置:', status.hasDbUrl ? '✅' : '❌');
  console.log('- 🗄️ 数据库脚本:', status.hasDbTables ? '✅' : '❌');
  console.log('- 🔍 本地服务器:', status.devServerRunning ? '✅' : '❌');
  console.log('- 🔨 构建状态:', status.buildPasses ? '✅' : '❌');
  console.log('- 🚀 已部署:', status.isDeployed ? '✅' : '❌');

  // 根据状态提供建议
  console.log('\n### 📋 下一步建议\n');

  if (!status.hasPackageJson) {
    console.log('#### 🚀 初始化项目');
    console.log('```bash');
    console.log('npx create-next-app@latest . --typescript --tailwind --app --no-src-dir');
    console.log('npm install @neondatabase/serverless dotenv');
    console.log('```');
    return;
  }

  if (status.nextVersion && status.nextVersion.startsWith('15.1')) {
    console.log('#### ⚠️ 安全漏洞警告');
    console.log('检测到存在安全漏洞的 Next.js 15.1.0！');
    console.log('\n**解决方案：**');
    console.log('```bash');
    console.log('npm install next@latest react@latest react-dom@latest');
    console.log('```');
  }

  if (!status.vercelLinked) {
    console.log('#### 🔗 链接到 Vercel');
    console.log('```bash');
    console.log('npm install -g vercel');
    console.log('vercel login');
    console.log('vercel link --yes');
    console.log('```');
    return;
  }

  if (!status.hasEnvFile || !status.hasDbUrl) {
    console.log('#### 🔧 配置环境变量');
    console.log('1. 在 Vercel 控制台创建 Neon 数据库');
    console.log('2. 添加环境变量：');
    console.log('```bash');
    console.log('vercel env add DATABASE_URL');
    console.log('# 选择所有环境：Production, Preview, Development');
    console.log('```');
    console.log('3. 拉取到本地：');
    console.log('```bash');
    console.log('vercel env pull .env.local');
    console.log('```');
    return;
  }

  if (!status.hasDbTables) {
    console.log('#### 🗄️ 初始化数据库');
    console.log('创建数据库初始化脚本：');
    console.log('```bash');
    console.log('mkdir -p scripts');
    console.log('# 创建 scripts/init-db.js');
    console.log('node scripts/init-db.js');
    console.log('```');
    return;
  }

  if (!status.devServerRunning) {
    console.log('#### 🔍 启动本地开发');
    console.log('```bash');
    console.log('npm run dev');
    console.log('```');
    console.log('然后访问 http://localhost:3000');
    return;
  }

  if (!status.buildPasses) {
    console.log('#### 🔨 修复构建问题');
    console.log('\n**常见问题：**');
    console.log('1. **ES Modules 错误**：');
    console.log('```bash');
    console.log('mv postcss.config.js postcss.config.cjs');
    console.log('```');
    console.log('2. **TypeScript 错误**：');
    console.log('- 检查 API 路由是否正确导出 HTTP 方法');
    console.log('- 确保类型定义正确');
    return;
  }

  if (!status.isDeployed) {
    console.log('#### 🚀 部署到生产环境');
    console.log('\n**部署前检查：**');
    console.log('- [ ] 所有测试通过');
    console.log('- [ ] 环境变量已添加到 Production');
    console.log('- [ ] 本地构建成功');
    console.log('\n**执行部署：**');
    console.log('```bash');
    console.log('vercel --prod');
    console.log('```');
    return;
  }

  console.log('#### ✅ 项目完成！');
  console.log('🎉 项目已成功部署！');
  console.log('\n**后续优化建议：**');
  console.log('1. 添加性能监控');
  console.log('2. 设置 CI/CD 自动部署');
  console.log('3. 配置自定义域名');
  console.log('4. 添加错误追踪（如 Sentry）');
}

// 运行检查
analyzeAndSuggest();