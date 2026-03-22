// =============================================================
//  ZAタイマー — script.js
//  子供（かりん・あお）のゲーム時間管理タイマー
// =============================================================

// ----- 定数 -----
const INITIAL_SECONDS = 60 * 60;   // 初期値: 60分（秒で管理）
const WARN_ORANGE_SEC = 30 * 60;   // 残り30分でオレンジ
const WARN_RED_SEC    = 10 * 60;   // 残り10分で赤

// ユーザー情報
const USER_PROFILES = {
    karin: { name: 'かりん', icon: '👧' },
    ao:    { name: 'あお',   icon: '👦' }
};

// ----- 状態変数 -----
let currentUser    = null;    // 'karin' または 'ao'
let remainingSeconds = INITIAL_SECONDS;
let timerInterval  = null;    // setInterval の ID（動いていないときは null）
let isRunning      = false;

// ----- DOM 要素 -----
const userSelectScreen = document.getElementById('user-select-screen');
const timerScreen      = document.getElementById('timer-screen');
const timeText         = document.getElementById('time-text');
const timerDisplay     = document.getElementById('timer-display');
const startBtn         = document.getElementById('start-btn');
const stopBtn          = document.getElementById('stop-btn');
const userDisplay      = document.getElementById('user-display');
const bonusInput       = document.getElementById('bonus-input');


// =============================================================
//  ユーティリティ: localStorageのキー名を作る
// =============================================================
function storageKey(base) {
    // 例: 'remainingSeconds_karin'
    return `${base}_${currentUser}`;
}


// =============================================================
//  自動リセット: 毎週月曜 07:00 を過ぎたらリセット
// =============================================================
function checkWeeklyReset() {
    const now = new Date();

    // 「直近の月曜07:00」の日時を計算する
    // getDay() は 0=日, 1=月, 2=火 ... 6=土
    const day = now.getDay();
    // 今日から何日前が月曜か（月曜なら0, 火曜なら1, ...）
    const daysFromMonday = (day === 0) ? 6 : day - 1;

    // 直近の月曜07:00 を Date で作る
    const lastMonday7am = new Date(now);
    lastMonday7am.setDate(now.getDate() - daysFromMonday);
    lastMonday7am.setHours(7, 0, 0, 0);

    // 前回リセット日時を取得（なければリセットを実行）
    const lastResetStr = localStorage.getItem('lastResetTimestamp');
    const lastReset    = lastResetStr ? new Date(lastResetStr) : null;

    // 「直近の月曜07:00」が まだ来ていない場合はリセット不要
    if (now < lastMonday7am) return;

    // 前回リセットが「直近の月曜07:00」より前なら → リセット実行
    if (!lastReset || lastReset < lastMonday7am) {
        console.log('週次リセットを実行します');

        // 全ユーザーの残り時間を 60分 に戻す
        for (const user of Object.keys(USER_PROFILES)) {
            localStorage.setItem(`remainingSeconds_${user}`, String(INITIAL_SECONDS));
        }
        // リセット日時を記録
        localStorage.setItem('lastResetTimestamp', now.toISOString());
    }
}


// =============================================================
//  ユーザー選択
// =============================================================
function selectUser(user) {
    currentUser = user;
    localStorage.setItem('selectedUser', user);

    // --- 週次リセットチェック ---
    checkWeeklyReset();

    // --- localStorageから残り時間を復元 ---
    const saved = localStorage.getItem(storageKey('remainingSeconds'));
    remainingSeconds = saved !== null ? parseInt(saved, 10) : INITIAL_SECONDS;

    // 念のため範囲チェック（壊れた値を防ぐ）
    if (isNaN(remainingSeconds) || remainingSeconds < 0) {
        remainingSeconds = INITIAL_SECONDS;
    }

    // --- 画面を切り替える ---
    userSelectScreen.classList.add('hidden');
    timerScreen.classList.remove('hidden');

    // ユーザー名・アイコンを表示
    const profile = USER_PROFILES[user];
    userDisplay.textContent = `${profile.icon} ${profile.name}`;

    // テーマクラスを切り替える（色が変わる）
    timerScreen.querySelector('.card').className = `card timer-card theme-${user}`;

    // タイマー表示を更新
    updateDisplay();

    // 停止状態にする（前の人が押しっぱなしでも初期化）
    stopTimer();
}


// =============================================================
//  ユーザー選択画面に戻る
// =============================================================
function goToUserSelect() {
    // 動いていたら止める
    stopTimer();

    timerScreen.classList.add('hidden');
    userSelectScreen.classList.remove('hidden');
    currentUser = null;
}


// =============================================================
//  タイマー: 表示を更新する
// =============================================================
function updateDisplay() {
    // 秒 → "MM:SS" 形式に変換
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    timeText.textContent =
        String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');

    // --- 色アラート ---
    timerDisplay.classList.remove('warn-orange', 'warn-red');
    if (remainingSeconds < WARN_RED_SEC) {
        // 残り10分未満 → 赤
        timerDisplay.classList.add('warn-red');
    } else if (remainingSeconds < WARN_ORANGE_SEC) {
        // 残り30分未満 → オレンジ
        timerDisplay.classList.add('warn-orange');
    }
}


// =============================================================
//  タイマー: 開始
// =============================================================
function startTimer() {
    if (isRunning) return;   // 二重起動防止

    isRunning = true;
    startBtn.disabled = true;
    stopBtn.disabled  = false;

    // 1秒ごとにカウントダウン
    timerInterval = setInterval(() => {
        remainingSeconds--;

        // localStorageに保存（画面を閉じても復元できる）
        localStorage.setItem(storageKey('remainingSeconds'), String(remainingSeconds));

        updateDisplay();

        // 0になったら止める
        if (remainingSeconds <= 0) {
            remainingSeconds = 0;
            stopTimer();
            alert('⏰ じかんが なくなったよ！');
        }
    }, 1000);
}


// =============================================================
//  タイマー: 停止（一時停止）
// =============================================================
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    isRunning = false;
    startBtn.disabled = (remainingSeconds <= 0);   // 0なら開始もできない
    stopBtn.disabled  = true;
}


// =============================================================
//  お手伝いボーナス: 指定分数を加算する
// =============================================================
function addBonus() {
    const minutes = parseInt(bonusInput.value, 10);

    // 入力チェック
    if (isNaN(minutes) || minutes <= 0) {
        alert('ふんすうを ただしく いれてね！');
        return;
    }

    remainingSeconds += minutes * 60;

    // 上限は設けないが、念のため int に保つ
    remainingSeconds = Math.floor(remainingSeconds);

    // 保存 & 表示更新
    localStorage.setItem(storageKey('remainingSeconds'), String(remainingSeconds));
    updateDisplay();

    // 0だったらスタートボタンを有効に戻す
    if (remainingSeconds > 0) {
        startBtn.disabled = isRunning;
    }

    // 入力欄をデフォルト（5分）に戻す
    bonusInput.value = 5;
}


// =============================================================
//  アプリ起動時: 前回のユーザーを自動復元（任意）
// =============================================================
(function init() {
    const saved = localStorage.getItem('selectedUser');
    // 前回ユーザーがいれば自動的に選択状態にする
    if (saved && USER_PROFILES[saved]) {
        selectUser(saved);
    }
})();
