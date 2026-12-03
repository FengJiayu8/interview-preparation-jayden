import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { execFile } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '..')
const distRoot = path.join(projectRoot, 'dist')
const dataDir = path.join(projectRoot, 'data')
const applicationsFile = path.join(dataDir, 'applications.json')
const profileDir = path.join(projectRoot, 'personal-statement')

function resolveProfileFile() {
  const preferred = [
    path.join(profileDir, '冯嘉裕_产品经理_完整版.md'),
    path.join(profileDir, 'profile.md'),
  ]
  for (const candidate of preferred) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  if (!existsSync(profileDir)) return preferred[1]
  const mdFiles = readdirSync(profileDir).filter((name) => name.endsWith('.md')).sort()
  if (mdFiles.length > 0) return path.join(profileDir, mdFiles[0])
  return preferred[1]
}
const materialsRoot = path.join(projectRoot, 'position-application')
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 5173)
const MAX_BODY_BYTES = 1_000_000
const MAX_JD_CHARS = 40_000
const execFileAsync = promisify(execFile)

const MATERIAL_TABS = [
  { key: '01', filename: '01-公司背景与业务生态.md', title: '01 公司背景与业务生态' },
  { key: '02', filename: '02-JD分析与面试作战方案.md', title: '02 JD分析与面试作战方案' },
  { key: '03', filename: '03-岗位申请CoverLetter.md', title: '03 岗位申请 Cover Letter' },
  { key: '04', filename: '04-岗位MEMORY.md', title: '04 岗位 MEMORY' },
]

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}

function resolveFilePath(urlPath) {
  let safePath = ''
  try {
    safePath = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '')
  } catch {
    return null
  }
  const candidate = path.normalize(path.join(distRoot, safePath))
  if (!candidate.startsWith(distRoot)) return null
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  const isRouteLikePath = safePath === '' || !path.extname(safePath)
  if (!isRouteLikePath) return null
  return path.join(distRoot, 'index.html')
}

function contentTypeFor(filePath) {
  return MIME_TYPES[path.extname(filePath)] || 'application/octet-stream'
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      const error = new Error('请求内容过大。')
      error.status = 413
      throw error
    }
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch {
    const error = new Error('请求 JSON 格式不正确。')
    error.status = 400
    throw error
  }
}

function isPrivateIp(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number)
    return a === 10
      || a === 127
      || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168)
      || a === 0
  }
  if (net.isIPv6(address)) {
    const normalized = address.toLowerCase()
    return normalized === '::1'
      || normalized === '::'
      || normalized.startsWith('fc')
      || normalized.startsWith('fd')
      || normalized.startsWith('fe80:')
  }
  return true
}

async function assertPublicUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('岗位链接格式不正确。')
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('岗位链接仅支持 HTTP 或 HTTPS。')
  }
  if (url.username || url.password || url.hostname.endsWith('.local')) {
    throw new Error('该岗位链接不允许访问。')
  }
  const addresses = await lookup(url.hostname, { all: true })
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) {
    throw new Error('岗位链接不能指向本机或内网地址。')
  }
  return url
}

async function fetchPublicPage(value, redirects = 0) {
  if (redirects > 3) throw new Error('岗位页面重定向次数过多。')
  const url = await assertPublicUrl(value)
  let response
  try {
    response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 CareerDossier/1.0',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1',
      },
    })
  } catch {
    const marker = '\n__CAREER_DOSSIER_STATUS__:'
    const { stdout } = await execFileAsync('/usr/bin/curl', [
      '--silent',
      '--show-error',
      '--compressed',
      '--max-time', '20',
      '--max-filesize', '2000000',
      '--user-agent', 'Mozilla/5.0 CareerDossier/1.0',
      '--header', 'Accept: text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1',
      '--write-out', `${marker}%{http_code}`,
      url.toString(),
    ], { maxBuffer: 2_500_000 })
    const markerIndex = stdout.lastIndexOf(marker)
    if (markerIndex < 0) throw new Error('岗位页面返回状态无法识别。')
    const status = Number(stdout.slice(markerIndex + marker.length).trim())
    const text = stdout.slice(0, markerIndex)
    if (status >= 300 && status < 400) throw new Error(`岗位页面需要重定向（HTTP ${status}）。`)
    if (status < 200 || status >= 300) throw new Error(`岗位页面访问失败（HTTP ${status}）。`)
    return {
      finalUrl: url.toString(),
      contentType: 'text/html',
      text,
    }
  }
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location')
    if (!location) throw new Error('岗位页面返回了无效重定向。')
    return fetchPublicPage(new URL(location, url).toString(), redirects + 1)
  }
  if (!response.ok) throw new Error(`岗位页面访问失败（HTTP ${response.status}）。`)
  const contentLength = Number(response.headers.get('content-length') || 0)
  if (contentLength > 2_000_000) throw new Error('岗位页面内容过大。')
  return {
    finalUrl: url.toString(),
    contentType: response.headers.get('content-type') || '',
    text: (await response.text()).slice(0, 500_000),
  }
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
}

function extractPageText(html) {
  return decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<(br|\/p|\/div|\/li|\/section|\/article|\/h[1-6])\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s*\n+/g, '\n')
      .trim(),
  ).slice(0, MAX_JD_CHARS)
}

async function extractJob(req, res) {
  const { url } = await readJsonBody(req)
  if (typeof url !== 'string' || !url.trim()) {
    sendJson(res, 400, { error: '请提供岗位链接。' })
    return
  }
  const targetUrl = (await assertPublicUrl(url.trim())).toString()
  const failures = []
  try {
    const page = await fetchPublicPage(targetUrl)
    const text = page.contentType.includes('html') ? extractPageText(page.text) : page.text.slice(0, MAX_JD_CHARS)
    if (text.length >= 200) {
      sendJson(res, 200, { url: page.finalUrl, text, provider: '岗位原页面' })
      return
    }
    failures.push('岗位原页面正文过短')
  } catch (error) {
    failures.push(error instanceof Error ? error.message : '岗位原页面访问失败')
  }

  const targetWithoutProtocol = targetUrl.replace(/^https?:\/\//i, '')
  for (const readerUrl of [
    `https://r.jina.ai/http://${targetWithoutProtocol}`,
    `https://r.jina.ai/https://${targetWithoutProtocol}`,
  ]) {
    try {
      const page = await fetchPublicPage(readerUrl)
      const text = page.text.trim().slice(0, MAX_JD_CHARS)
      if (text.length < 200) {
        failures.push('可读代理返回内容过短')
        continue
      }
      sendJson(res, 200, { url: targetUrl, text, provider: 'Jina Reader' })
      return
    } catch (error) {
      failures.push(error instanceof Error ? error.message : '可读代理访问失败')
    }
  }
  sendJson(res, 422, { error: `无法获取有效 JD（${failures.join('；')}）。` })
}

const SERVICE_STATUS = {
  ok: true,
  mode: 'agent-skill',
  materialGeneration: 'external',
}

function normalizeStr(value) {
  return typeof value === 'string' ? value.trim() : ''
}

async function readApplicationsStore() {
  await mkdir(dataDir, { recursive: true })
  if (!existsSync(applicationsFile)) {
    const initial = { version: '2', updatedAt: new Date().toISOString(), records: [] }
    await writeFile(applicationsFile, `${JSON.stringify(initial, null, 2)}\n`, 'utf8')
    return initial
  }
  const raw = await readFile(applicationsFile, 'utf8')
  const parsed = JSON.parse(raw)
  const records = Array.isArray(parsed?.records) ? parsed.records : []
  return {
    version: parsed?.version || '2',
    updatedAt: parsed?.updatedAt || new Date().toISOString(),
    records,
  }
}

async function writeApplicationsStore(store) {
  await mkdir(dataDir, { recursive: true })
  const next = {
    version: store.version || '2',
    updatedAt: new Date().toISOString(),
    records: Array.isArray(store.records) ? store.records : [],
  }
  await writeFile(applicationsFile, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  return next
}

async function handleGetApplications(res) {
  const store = await readApplicationsStore()
  sendJson(res, 200, {
    records: store.records,
    total: store.records.length,
    updatedAt: store.updatedAt,
  })
}

async function handleCreateApplication(req, res) {
  const body = await readJsonBody(req)
  const role = normalizeStr(body.role)
  const company = normalizeStr(body.company)
  const url = normalizeStr(body.url)
  if (!role || !company) {
    sendJson(res, 400, { error: '请提供岗位名称（role）和公司名称（company）。' })
    return
  }

  const store = await readApplicationsStore()
  const roleKey = `${company.toLowerCase()}::${role.toLowerCase()}`
  const urlKey = url.toLowerCase()
  const duplicate = store.records.find((item) => {
    if (urlKey && normalizeStr(item.url).toLowerCase() === urlKey) return true
    const itemKey = `${normalizeStr(item.company).toLowerCase()}::${normalizeStr(item.role).toLowerCase()}`
    return itemKey === roleKey
  })
  if (duplicate) {
    sendJson(res, 409, { error: '该投递记录已存在（同链接或同公司岗位）。', duplicate })
    return
  }

  const now = new Date().toISOString()
  const record = {
    id: normalizeStr(body.id) || `app-${randomUUID().slice(0, 8)}`,
    role,
    company,
    city: normalizeStr(body.city),
    url,
    source: normalizeStr(body.source) || 'Agent',
    status: normalizeStr(body.status) || 'applied',
    appliedAt: normalizeStr(body.appliedAt) || now.slice(0, 10),
    notes: normalizeStr(body.notes),
    materialsFolder: normalizeStr(body.materialsFolder),
    createdAt: now,
    updatedAt: now,
  }
  store.records.unshift(record)
  await writeApplicationsStore(store)
  sendJson(res, 201, { record })
}

async function handleUpdateApplication(req, res, id) {
  const body = await readJsonBody(req)
  const store = await readApplicationsStore()
  const index = store.records.findIndex((item) => item.id === id)
  if (index < 0) {
    sendJson(res, 404, { error: '未找到对应的投递记录。' })
    return
  }
  const current = store.records[index]
  const updated = {
    ...current,
    ...(typeof body.status === 'string' ? { status: body.status.trim() } : {}),
    ...(typeof body.notes === 'string' ? { notes: body.notes } : {}),
    ...(typeof body.materialsFolder === 'string' ? { materialsFolder: body.materialsFolder.trim() } : {}),
    updatedAt: new Date().toISOString(),
  }
  store.records[index] = updated
  await writeApplicationsStore(store)
  sendJson(res, 200, { record: updated })
}

async function handleDeleteApplication(res, id) {
  const store = await readApplicationsStore()
  const nextRecords = store.records.filter((item) => item.id !== id)
  if (nextRecords.length === store.records.length) {
    sendJson(res, 404, { error: '未找到对应的投递记录。' })
    return
  }
  store.records = nextRecords
  await writeApplicationsStore(store)
  sendJson(res, 200, { ok: true, deletedId: id })
}

async function handleGetProfile(res) {
  const targetFile = resolveProfileFile()
  if (!existsSync(targetFile)) {
    sendJson(res, 404, { error: '个人完整档案尚未生成。' })
    return
  }
  const [content, fileStat] = await Promise.all([
    readFile(targetFile, 'utf8'),
    stat(targetFile),
  ])
  sendJson(res, 200, {
    content,
    updatedAt: fileStat.mtime.toISOString(),
    filename: path.basename(targetFile),
  })
}

async function handleGetMaterials(res, searchParams) {
  const folder = normalizeStr(searchParams.get('folder'))
  if (!folder || folder.includes('..') || folder.includes('/') || folder.includes('\\')) {
    sendJson(res, 400, { error: '请提供合法的材料文件夹名称。' })
    return
  }
  const targetDir = path.resolve(materialsRoot, folder)
  if (!targetDir.startsWith(`${materialsRoot}${path.sep}`)) {
    sendJson(res, 400, { error: '非法的材料路径。' })
    return
  }
  if (!existsSync(targetDir) || !statSync(targetDir).isDirectory()) {
    sendJson(res, 404, { error: `未找到材料目录：${folder}` })
    return
  }

  const tabs = await Promise.all(
    MATERIAL_TABS.map(async (tab) => {
      const filePath = path.join(targetDir, tab.filename)
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        return { ...tab, content: null, updatedAt: null }
      }
      const [content, fileStat] = await Promise.all([
        readFile(filePath, 'utf8'),
        stat(filePath),
      ])
      return {
        ...tab,
        content,
        updatedAt: fileStat.mtime.toISOString(),
      }
    }),
  )

  sendJson(res, 200, { folder, tabs })
}

async function handleApi(req, res, requestUrl) {
  const { pathname, searchParams } = requestUrl
  if (req.method === 'GET' && pathname === '/api/status') {
    sendJson(res, 200, SERVICE_STATUS)
    return true
  }
  if (req.method === 'POST' && pathname === '/api/jobs/extract') {
    await extractJob(req, res)
    return true
  }
  if (req.method === 'GET' && pathname === '/api/applications') {
    await handleGetApplications(res)
    return true
  }
  if (req.method === 'POST' && pathname === '/api/applications') {
    await handleCreateApplication(req, res)
    return true
  }
  if (pathname.startsWith('/api/applications/')) {
    const id = decodeURIComponent(pathname.slice('/api/applications/'.length))
    if (!id || id.includes('/')) {
      sendJson(res, 400, { error: '无效的投递记录 ID。' })
      return true
    }
    if (req.method === 'PATCH') {
      await handleUpdateApplication(req, res, id)
      return true
    }
    if (req.method === 'DELETE') {
      await handleDeleteApplication(res, id)
      return true
    }
  }
  if (req.method === 'GET' && pathname === '/api/profile') {
    await handleGetProfile(res)
    return true
  }
  if (req.method === 'GET' && pathname === '/api/materials') {
    await handleGetMaterials(res, searchParams)
    return true
  }
  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'API endpoint not found.' })
    return true
  }
  return false
}

async function start() {
  if (!existsSync(distRoot)) throw new Error('dist 目录不存在，请先执行 npm run build。')

  const server = http.createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url || '/', `http://${host}:${port}`)
      if (await handleApi(req, res, requestUrl)) return

      const filePath = resolveFilePath(req.url || '/')
      if (!filePath || !existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Not Found')
        return
      }
      if (req.method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': contentTypeFor(filePath) })
        res.end()
        return
      }
      res.writeHead(200, { 'Content-Type': contentTypeFor(filePath) })
      createReadStream(filePath).pipe(res)
    } catch (error) {
      const status = Number(error?.status) || 500
      const message = error instanceof Error ? error.message : 'Unknown server error'
      if ((req.url || '').startsWith('/api/')) {
        sendJson(res, status, { error: message })
      } else {
        res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end(message)
      }
    }
  })

  server.listen(port, host, async () => {
    process.stdout.write(`[career-dossier] stable server ready at http://${host}:${port}/\n`)
    await readFile(path.join(distRoot, 'index.html'))
  })
}

start().catch((error) => {
  const message = error instanceof Error ? error.stack || error.message : String(error)
  process.stderr.write(`${message}\n`)
  process.exit(1)
})
