// Gemini Content Script for Trinity Cycle
// UTF-8 エンコーディング

(function() {
  'use strict';

  const PLATFORM_NAME = 'Gemini';
  const NEXT_PLATFORM = 'claude';

  // メッセージリスナー
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'startTrinityCycle') {
      startCycle();
      sendResponse({ success: true });
    } else if (message.action === 'receiveMessage') {
      receiveAndSendMessage(message.message);
      sendResponse({ success: true });
    }
    return true;
  });

  // Trinity Cycle開始
  function startCycle() {
    try {
      const lastMessage = extractLastMessage();
      if (!lastMessage) {
        showNotification('メッセージが見つかりません');
        return;
      }

      const signedMessage = createSignedMessage(lastMessage);
      transferToNextPlatform(signedMessage);
      showNotification('Claudeに転送しました');
    } catch (error) {
      console.error('Cycle開始エラー:', error);
      showNotification('エラーが発生しました');
    }
  }

  // メッセージを受信して送信
  function receiveAndSendMessage(messageText) {
    try {
      setTimeout(() => {
        insertMessage(messageText);
        showNotification('メッセージを受信しました');
      }, 1000);
    } catch (error) {
      console.error('メッセージ受信エラー:', error);
    }
  }

  // 最後のメッセージを抽出
  function extractLastMessage() {
    // Geminiの最新アシスタントメッセージを取得
    const selectors = [
      '.model-response-text',
      '[data-test-id="model-response"]',
      '.message-content',
      '[class*="model-response"]',
      '[class*="markdown"]'
    ];

    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        const lastElement = elements[elements.length - 1];
        let text = lastElement.innerText || lastElement.textContent;
        text = text.trim();
        if (text) {
          return text;
        }
      }
    }

    // フォールバック: より広範囲な検索
    const allPossibleMessages = document.querySelectorAll('[class*="message"], [class*="response"], div[class*="markdown"]');
    for (let i = allPossibleMessages.length - 1; i >= 0; i--) {
      const msg = allPossibleMessages[i];
      // ユーザーメッセージではないことを確認
      if (msg.querySelector('[class*="user"]')) {
        continue;
      }
      let text = msg.innerText || msg.textContent;
      text = text.trim();
      if (text && text.length > 10) {
        return text;
      }
    }

    return null;
  }

  // 署名付きメッセージを作成
  function createSignedMessage(message) {
    const timestamp = new Date().toISOString();
    const signature = `--- Trinity Cycle ---\nFrom: ${PLATFORM_NAME}\nTime: ${timestamp}\n--- Message ---\n`;
    return signature + message;
  }

  // 次のプラットフォームに転送
  function transferToNextPlatform(message) {
    chrome.runtime.sendMessage({
      action: 'transferMessage',
      data: {
        targetPlatform: NEXT_PLATFORM,
        message: message
      }
    });
  }

  // メッセージを入力欄に挿入して送信
  function insertMessage(messageText) {
    // Geminiの入力欄を探す
    const inputSelectors = [
      'rich-textarea[aria-label*="プロンプト"]',
      'rich-textarea',
      'textarea[aria-label*="プロンプト"]',
      'div[contenteditable="true"]',
      'textarea',
      '[role="textbox"]'
    ];

    let inputElement = null;
    for (const selector of inputSelectors) {
      const element = document.querySelector(selector);
      if (element && element.offsetParent !== null) {
        inputElement = element;
        break;
      }
    }

    if (!inputElement) {
      console.error('入力欄が見つかりません');
      return;
    }

    // メッセージを挿入
    inputElement.focus();

    if (inputElement.tagName === 'TEXTAREA' || inputElement.tagName === 'RICH-TEXTAREA') {
      // textareaまたはrich-textareaの場合
      if (inputElement.tagName === 'RICH-TEXTAREA') {
        // rich-textareaの内部のtextareaを探す
        const innerTextarea = inputElement.querySelector('textarea');
        if (innerTextarea) {
          innerTextarea.value = messageText;
          const inputEvent = new Event('input', { bubbles: true });
          innerTextarea.dispatchEvent(inputEvent);
        }
      } else {
        inputElement.value = messageText;
        const inputEvent = new Event('input', { bubbles: true });
        inputElement.dispatchEvent(inputEvent);
      }

      // Changeイベントもトリガー
      const changeEvent = new Event('change', { bubbles: true });
      inputElement.dispatchEvent(changeEvent);
    } else {
      // contenteditable divの場合
      inputElement.innerText = messageText;
      const inputEvent = new Event('input', { bubbles: true });
      inputElement.dispatchEvent(inputEvent);
    }

    // 送信ボタンを探してクリック
    setTimeout(() => {
      const sendButtonSelectors = [
        'button[aria-label*="送信"]',
        'button[aria-label*="Send"]',
        'button[type="submit"]',
        'button mat-icon[aria-label*="送信"]',
        'button:has(mat-icon)'
      ];

      for (const selector of sendButtonSelectors) {
        const buttons = document.querySelectorAll(selector);
        for (const button of buttons) {
          if (button.offsetParent !== null && !button.disabled) {
            // ボタンのaria-labelやtextContentを確認
            const label = button.getAttribute('aria-label') || button.textContent || '';
            if (label.includes('送信') || label.includes('Send') || label.includes('submit')) {
              button.click();
              return;
            }
          }
        }
      }

      // フォールバック: すべてのボタンから送信ボタンを探す
      const allButtons = document.querySelectorAll('button');
      for (const button of allButtons) {
        const label = button.getAttribute('aria-label') || button.textContent || '';
        if ((label.includes('送信') || label.includes('Send')) && button.offsetParent !== null && !button.disabled) {
          button.click();
          return;
        }
      }
    }, 500);
  }

  // 通知を表示
  function showNotification(text) {
    const notification = document.createElement('div');
    notification.textContent = text;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #1a73e8;
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 10000;
      font-family: sans-serif;
      font-size: 14px;
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // アニメーションスタイルを追加
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(400px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
      from { transform: translateX(0); opacity: 1; }
      to { transform: translateX(400px); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  console.log('Trinity Cycle - Gemini Content Script Loaded');
})();
