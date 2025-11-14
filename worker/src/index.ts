/**
 * Image Studio WebDAV 代理服务
 *
 * 功能:
 * 1. 绕过浏览器 CORS 限制
 * 2. 代理 WebDAV 请求到目标服务器
 * 3. 支持 Basic 认证
 * 4. 返回 CORS 友好的响应头
 */

export interface Env {
  // 可选: 在 Cloudflare Dashboard 配置环境变量
  DEFAULT_WEBDAV_URL?: string;
}

/**
 * CORS 响应头配置
 */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*', // 生产环境建议改为具体域名
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PROPFIND, MKCOL',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-WebDAV-URL, X-WebDAV-Username, X-WebDAV-Password, Depth',
  'Access-Control-Max-Age': '86400', // 24小时
};

/**
 * 处理 OPTIONS 预检请求
 */
function handleOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * 添加 CORS 头到响应
 */
function addCorsHeaders(response: Response): Response {
  const newHeaders = new Headers(response.headers);
  Object.entries(CORS_HEADERS).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}

/**
 * 从 Base64 编码的凭证解析用户名和密码
 */
function parseBasicAuth(authHeader: string): { username: string; password: string } | null {
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Basic') {
    return null;
  }

  try {
    const decoded = atob(parts[1]);
    const [username, password] = decoded.split(':');
    return { username, password };
  } catch {
    return null;
  }
}

/**
 * 构建 WebDAV 请求
 */
async function buildWebDAVRequest(
  url: string,
  method: string,
  headers: Headers,
  body: ReadableStream<Uint8Array> | null
): Promise<Request> {
  const webdavHeaders = new Headers();

  // 复制必要的请求头
  if (headers.has('Content-Type')) {
    webdavHeaders.set('Content-Type', headers.get('Content-Type')!);
  }
  if (headers.has('Authorization')) {
    webdavHeaders.set('Authorization', headers.get('Authorization')!);
  }
  if (headers.has('Depth')) {
    webdavHeaders.set('Depth', headers.get('Depth')!);
  }

  return new Request(url, {
    method,
    headers: webdavHeaders,
    body: body && method !== 'GET' && method !== 'HEAD' ? body : null,
  });
}

/**
 * 主处理函数
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // 处理 OPTIONS 预检请求
    if (request.method === 'OPTIONS') {
      return handleOptions();
    }

    try {
      // 解析请求体
      const requestData = await request.json() as {
        action: 'test' | 'list' | 'upload' | 'download' | 'mkdir' | 'delete';
        webdavUrl: string;
        username: string;
        password: string;
        path?: string;
        data?: string;
      };

      const { action, webdavUrl, username, password, path, data } = requestData;

      // 验证必需参数
      if (!webdavUrl || !username || !password) {
        return addCorsHeaders(new Response(
          JSON.stringify({ error: '缺少 WebDAV 连接信息' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        ));
      }

      // 构建认证头
      const authHeader = `Basic ${btoa(`${username}:${password}`)}`;

      // 根据不同操作执行对应的 WebDAV 请求
      let response: Response;

      switch (action) {
        case 'test':
          // 测试连接 - 执行 PROPFIND 请求
          response = await fetch(webdavUrl, {
            method: 'PROPFIND',
            headers: {
              'Authorization': authHeader,
              'Depth': '0',
            },
          });

          if (response.ok || response.status === 207) { // 207 Multi-Status
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, message: '连接成功' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: `连接失败: ${response.status} ${errorText}` }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        case 'list':
          // 列出目录内容
          if (!path) {
            return addCorsHeaders(new Response(
              JSON.stringify({ error: '缺少 path 参数' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            ));
          }

          const listUrl = `${webdavUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
          response = await fetch(listUrl, {
            method: 'PROPFIND',
            headers: {
              'Authorization': authHeader,
              'Depth': '1',
            },
          });

          if (response.ok || response.status === 207) {
            const xmlText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, data: xmlText }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: errorText }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        case 'upload':
          // 上传文件
          if (!path || !data) {
            return addCorsHeaders(new Response(
              JSON.stringify({ error: '缺少 path 或 data 参数' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            ));
          }

          const uploadUrl = `${webdavUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
          response = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
              'Authorization': authHeader,
              'Content-Type': 'application/json',
            },
            body: data,
          });

          if (response.ok || response.status === 201 || response.status === 204) {
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, message: '上传成功' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: errorText }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        case 'download':
          // 下载文件
          if (!path) {
            return addCorsHeaders(new Response(
              JSON.stringify({ error: '缺少 path 参数' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            ));
          }

          const downloadUrl = `${webdavUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
          response = await fetch(downloadUrl, {
            method: 'GET',
            headers: {
              'Authorization': authHeader,
            },
          });

          if (response.ok) {
            const fileData = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, data: fileData }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: errorText }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        case 'mkdir':
          // 创建目录
          if (!path) {
            return addCorsHeaders(new Response(
              JSON.stringify({ error: '缺少 path 参数' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            ));
          }

          const mkdirUrl = `${webdavUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
          response = await fetch(mkdirUrl, {
            method: 'MKCOL',
            headers: {
              'Authorization': authHeader,
            },
          });

          if (response.ok || response.status === 201) {
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, message: '目录创建成功' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else if (response.status === 405) {
            // 405 Method Not Allowed 通常表示目录已存在
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, message: '目录已存在' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: errorText }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        case 'delete':
          // 删除文件或目录
          if (!path) {
            return addCorsHeaders(new Response(
              JSON.stringify({ error: '缺少 path 参数' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            ));
          }

          const deleteUrl = `${webdavUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
          response = await fetch(deleteUrl, {
            method: 'DELETE',
            headers: {
              'Authorization': authHeader,
            },
          });

          if (response.ok || response.status === 204) {
            return addCorsHeaders(new Response(
              JSON.stringify({ success: true, message: '删除成功' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ));
          } else {
            const errorText = await response.text();
            return addCorsHeaders(new Response(
              JSON.stringify({ success: false, error: errorText }),
              { status: response.status, headers: { 'Content-Type': 'application/json' } }
            ));
          }

        default:
          return addCorsHeaders(new Response(
            JSON.stringify({ error: `不支持的操作: ${action}` }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          ));
      }
    } catch (error) {
      console.error('WebDAV 代理错误:', error);
      return addCorsHeaders(new Response(
        JSON.stringify({
          error: '代理服务器内部错误',
          details: error instanceof Error ? error.message : String(error),
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      ));
    }
  },
};
