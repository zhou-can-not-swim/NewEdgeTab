// 后台服务 - 用于绕过 CORS 限制获取 Bing 每日壁纸
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'fetchBingBg') {
    fetch('https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN')
      .then(r => r.json())
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // 保持消息通道打开，等待异步响应
  }
});
