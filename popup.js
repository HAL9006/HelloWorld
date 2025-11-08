// Trinity Cycle Popup Script
// UTF-8 エンコーディング

document.addEventListener('DOMContentLoaded', () => {
  // 要素を取得
  const startCycleBtn = document.getElementById('startCycle');
  const statusText = document.getElementById('statusText');
  const statusIndicator = document.getElementById('statusIndicator');
  const lastTransferDiv = document.getElementById('lastTransfer');

  // 初期化
  updateStatus();
  updateLastTransferInfo();

  // ボタンイベントリスナー
  startCycleBtn.addEventListener('click', () => {
    startTrinityCycle();
  });

  // ステータス更新（定期的に）
  setInterval(updateStatus, 2000);
  setInterval(updateLastTransferInfo, 3000);

  // Trinity Cycle開始
  function startTrinityCycle() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0];

      if (!currentTab || !currentTab.url) {
        showError('アクティブなタブが見つかりません');
        return;
      }

      const url = currentTab.url;

      // サポートされているプラットフォームかチェック
      if (!isSupportedPlatform(url)) {
        showError('サポートされていないページです\nClaude、ChatGPT、Geminiのページで使用してください');
        return;
      }

      // バックグラウンドスクリプトにメッセージ送信
      chrome.runtime.sendMessage({ action: 'startCycle' }, (response) => {
        if (chrome.runtime.lastError) {
          showError('エラー: ' + chrome.runtime.lastError.message);
          return;
        }

        if (response && response.success) {
          showSuccess('Trinity Cycle を開始しました');
          updateStatusIndicator('active');
        } else {
          showError('Trinity Cycle の開始に失敗しました');
        }
      });
    });
  }

  // サポートされているプラットフォームかチェック
  function isSupportedPlatform(url) {
    return (
      url.includes('claude.ai') ||
      url.includes('chatgpt.com') ||
      url.includes('chat.openai.com') ||
      url.includes('gemini.google.com')
    );
  }

  // ステータス更新
  function updateStatus() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0];

      if (!currentTab || !currentTab.url) {
        statusText.textContent = '対応ページではありません';
        updateStatusIndicator('inactive');
        return;
      }

      const url = currentTab.url;

      if (url.includes('claude.ai')) {
        statusText.textContent = 'Claude で準備完了';
        updateStatusIndicator('ready');
      } else if (url.includes('chatgpt.com') || url.includes('chat.openai.com')) {
        statusText.textContent = 'ChatGPT で準備完了';
        updateStatusIndicator('ready');
      } else if (url.includes('gemini.google.com')) {
        statusText.textContent = 'Gemini で準備完了';
        updateStatusIndicator('ready');
      } else {
        statusText.textContent = '対応ページではありません';
        updateStatusIndicator('inactive');
      }
    });
  }

  // ステータスインジケーター更新
  function updateStatusIndicator(status) {
    statusIndicator.style.animation = 'none';

    switch (status) {
      case 'ready':
        statusIndicator.style.background = '#4CAF50';
        statusIndicator.style.animation = 'pulse 2s ease-in-out infinite';
        break;
      case 'active':
        statusIndicator.style.background = '#2196F3';
        statusIndicator.style.animation = 'pulse 0.5s ease-in-out infinite';
        setTimeout(() => {
          updateStatusIndicator('ready');
        }, 3000);
        break;
      case 'inactive':
        statusIndicator.style.background = '#9E9E9E';
        break;
      default:
        statusIndicator.style.background = '#4CAF50';
    }
  }

  // 最終転送情報を更新
  function updateLastTransferInfo() {
    chrome.storage.local.get(['lastMessage', 'lastTransferTime'], (result) => {
      if (result.lastMessage && result.lastTransferTime) {
        const time = new Date(result.lastTransferTime);
        const timeString = time.toLocaleString('ja-JP', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });

        const messagePreview = result.lastMessage.substring(0, 100);
        const displayText = `時刻: ${timeString}\n\nメッセージ:\n${messagePreview}${result.lastMessage.length > 100 ? '...' : ''}`;

        lastTransferDiv.textContent = displayText;
      } else {
        lastTransferDiv.textContent = 'まだ転送がありません';
      }
    });
  }

  // 成功メッセージ表示
  function showSuccess(message) {
    statusText.textContent = message;
    statusText.style.color = '#4CAF50';
    setTimeout(() => {
      statusText.style.color = '#333';
      updateStatus();
    }, 3000);
  }

  // エラーメッセージ表示
  function showError(message) {
    statusText.textContent = message;
    statusText.style.color = '#f44336';
    updateStatusIndicator('inactive');
    setTimeout(() => {
      statusText.style.color = '#333';
      updateStatus();
    }, 5000);
  }

  // キーボードショートカット情報の更新（オプション）
  chrome.commands.getAll((commands) => {
    commands.forEach((command) => {
      if (command.name === 'trinity-cycle' && command.shortcut) {
        // ショートカットが設定されていればそれを表示
        const shortcutInfo = document.querySelector('.shortcut-info');
        if (shortcutInfo && command.shortcut) {
          const keys = command.shortcut.split('+').map(key => `<kbd>${key.trim()}</kbd>`).join(' + ');
          shortcutInfo.innerHTML = `ショートカット: ${keys}`;
        }
      }
    });
  });
});
