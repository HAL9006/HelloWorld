// Trinity Cycle Background Service Worker
// Alt+Shift+T でTrinity Cycleを実行

chrome.commands.onCommand.addListener((command) => {
  if (command === 'trinity-cycle') {
    executeTrinityCycle();
  }
});

// メッセージリスナー
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startCycle') {
    executeTrinityCycle();
    sendResponse({ success: true });
  } else if (message.action === 'getStatus') {
    chrome.storage.local.get(['cycleStatus'], (result) => {
      sendResponse({ status: result.cycleStatus || 'idle' });
    });
    return true;
  } else if (message.action === 'transferMessage') {
    handleMessageTransfer(message.data);
    sendResponse({ success: true });
  }
  return true;
});

async function executeTrinityCycle() {
  try {
    // 現在のアクティブタブを取得
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.url) {
      console.error('アクティブなタブが見つかりません');
      return;
    }

    // 現在のURLに応じてコンテンツスクリプトにメッセージ送信
    const url = tab.url;

    if (url.includes('claude.ai')) {
      chrome.tabs.sendMessage(tab.id, { action: 'startTrinityCycle' });
    } else if (url.includes('chatgpt.com') || url.includes('chat.openai.com')) {
      chrome.tabs.sendMessage(tab.id, { action: 'startTrinityCycle' });
    } else if (url.includes('gemini.google.com')) {
      chrome.tabs.sendMessage(tab.id, { action: 'startTrinityCycle' });
    } else {
      console.error('サポートされていないページです');
    }
  } catch (error) {
    console.error('Trinity Cycle実行エラー:', error);
  }
}

async function handleMessageTransfer(data) {
  const { targetPlatform, message } = data;

  // ステータスを保存
  await chrome.storage.local.set({
    lastMessage: message,
    lastTransferTime: new Date().toISOString()
  });

  // ターゲットプラットフォームのタブを検索または作成
  const platformUrls = {
    'chatgpt': 'https://chatgpt.com/',
    'gemini': 'https://gemini.google.com/app',
    'claude': 'https://claude.ai/new'
  };

  const targetUrl = platformUrls[targetPlatform];
  if (!targetUrl) {
    console.error('不明なプラットフォーム:', targetPlatform);
    return;
  }

  try {
    // 既存のタブを検索
    const tabs = await chrome.tabs.query({});
    const existingTab = tabs.find(tab => tab.url && tab.url.includes(platformUrls[targetPlatform].split('/')[2]));

    if (existingTab) {
      // 既存のタブをアクティブにしてメッセージを送信
      await chrome.tabs.update(existingTab.id, { active: true });

      // タブが完全に読み込まれるまで待機
      setTimeout(() => {
        chrome.tabs.sendMessage(existingTab.id, {
          action: 'receiveMessage',
          message: message
        });
      }, 1000);
    } else {
      // 新しいタブを作成
      const newTab = await chrome.tabs.create({ url: targetUrl, active: true });

      // タブが読み込まれるのを待ってからメッセージを送信
      chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
        if (tabId === newTab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          setTimeout(() => {
            chrome.tabs.sendMessage(newTab.id, {
              action: 'receiveMessage',
              message: message
            });
          }, 2000);
        }
      });
    }
  } catch (error) {
    console.error('メッセージ転送エラー:', error);
  }
}
