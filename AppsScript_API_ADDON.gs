
/* ===== BIM MARKET V21 API ADD-ON =====
 * 기존 V14 Code.gs 맨 아래에 그대로 붙여넣으세요.
 * 그리고 기존 doGet() 함수는 아래의 doGet(e)로 교체하세요.
 */

const BIM_API_SECRET = 'dW_SWn9wI55WE9pXAeruZIbYt0PuE8ZMTF80uOKWUMs';

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};

  if (params.api === '1') {
    try {
      verifyApiSecret_(params.secret);

      const action = String(params.action || '');

      if (action === 'initial') {
        return jsonOutput_({
          ok: true,
          data: getInitialData(params.campId)
        });
      }

      if (action === 'health') {
        return jsonOutput_({
          ok: true,
          message: 'BIM MARKET API 연결 성공'
        });
      }

      throw new Error('지원하지 않는 API 요청입니다.');
    } catch (error) {
      return jsonOutput_({
        ok: false,
        error: String(error.message || error)
      });
    }
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('BIM MARKET POS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const body = JSON.parse(
      e && e.postData && e.postData.contents
        ? e.postData.contents
        : '{}'
    );

    verifyApiSecret_(body.secret);

    const action = String(body.action || '');

    if (action === 'checkout') {
      return jsonOutput_({
        ok: true,
        data: checkout(body.order)
      });
    }

    if (action === 'service') {
      return jsonOutput_({
        ok: true,
        data: processService(body.order)
      });
    }

    throw new Error('지원하지 않는 API 요청입니다.');
  } catch (error) {
    return jsonOutput_({
      ok: false,
      error: String(error.message || error)
    });
  }
}

function verifyApiSecret_(secret) {
  if (String(secret || '') !== BIM_API_SECRET) {
    throw new Error('API 인증에 실패했습니다.');
  }
}

function jsonOutput_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
