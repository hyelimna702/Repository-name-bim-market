const APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_URL ||
  'PASTE_YOUR_APPS_SCRIPT_EXEC_URL_HERE';

const API_SECRET = 'dW_SWn9wI55WE9pXAeruZIbYt0PuE8ZMTF80uOKWUMs';

exports.handler = async function handler(event) {
  try {
    if (!APPS_SCRIPT_URL.startsWith('https://script.google.com/macros/s/')) {
      return response(500, {
        ok: false,
        error: 'Netlify 환경변수 APPS_SCRIPT_URL을 설정해주세요.'
      });
    }

    if (event.httpMethod === 'GET') {
      const query = event.queryStringParameters || {};
      const url = new URL(APPS_SCRIPT_URL);

      url.searchParams.set('api', '1');
      url.searchParams.set('secret', API_SECRET);

      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      });

      const upstream = await fetch(url.toString(), {
        method: 'GET',
        redirect: 'follow',
        headers: { 'Accept': 'application/json' }
      });

      const text = await upstream.text();

      return {
        statusCode: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        },
        body: text
      };
    }

    if (event.httpMethod === 'POST') {
      const payload = JSON.parse(event.body || '{}');

      const upstream = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          ...payload,
          secret: API_SECRET
        })
      });

      const text = await upstream.text();

      return {
        statusCode: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        },
        body: text
      };
    }

    return response(405, {
      ok: false,
      error: '허용되지 않는 요청 방식입니다.'
    });
  } catch (error) {
    return response(500, {
      ok: false,
      error: error.message || String(error)
    });
  }
};

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}
