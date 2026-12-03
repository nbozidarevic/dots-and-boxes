// Static server for E2E: serves the production build under the same
// /dots-and-boxes/ base path the GitHub Pages deploy uses.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const base = '/dots-and-boxes'
const port = Number(process.env.E2E_PORT ?? 4173)

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', `http://127.0.0.1:${port}`)
    if (!url.pathname.startsWith(base)) {
      response.writeHead(404).end('not found')
      return
    }
    const relative = url.pathname.slice(base.length)
    const file = join(root, relative === '' || relative === '/' ? '/index.html' : relative)
    if (!file.startsWith(root)) {
      response.writeHead(403).end('forbidden')
      return
    }
    const body = await readFile(file)
    const extension = file.slice(file.lastIndexOf('.'))
    response.writeHead(200, {
      'content-type': contentTypes[extension] ?? 'application/octet-stream',
    })
    response.end(body)
  } catch {
    response.writeHead(404).end('not found')
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`e2e server: http://127.0.0.1:${port}${base}/`)
})
