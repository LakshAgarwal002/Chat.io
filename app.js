// Firebase Configuration - Using a free service for real-time chat
const STORAGE_KEY = 'friendChatData';

let currentUser = null;
let currentRoom = null;
let allMessages = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    const roomId = getOrCreateRoomId();
    displayChatUrl(roomId);
    setupEventListeners();
    loadMessages();
}

function getOrCreateRoomId() {
    const params = new URLSearchParams(window.location.search);
    let roomId = params.get('room');
    
    if (!roomId) {
        roomId = 'room_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        window.history.replaceState({}, '', `?room=${roomId}`);
    }
    
    currentRoom = roomId;
    return roomId;
}

function displayChatUrl(roomId) {
    const baseUrl = window.location.origin + window.location.pathname;
    const chatUrl = `${baseUrl}?room=${roomId}`;
    document.getElementById('chatUrl').textContent = chatUrl;
}

function setupEventListeners() {
    const joinBtn = document.getElementById('joinBtn');
    const usernameInput = document.getElementById('usernameInput');
    const leaveBtn = document.getElementById('leaveBtn');
    const sendBtn = document.getElementById('sendBtn');
    const messageInput = document.getElementById('messageInput');
    const emojiBtn = document.getElementById('emojiBtn');
    const stickerBtn = document.getElementById('stickerBtn');
    const gifBtn = document.getElementById('gifBtn');
    const copyUrlBtn = document.getElementById('copyUrlBtn');

    joinBtn.addEventListener('click', joinChat);
    usernameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') joinChat();
    });

    leaveBtn.addEventListener('click', leaveChat);
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    emojiBtn.addEventListener('click', toggleEmojiPicker);
    stickerBtn.addEventListener('click', toggleStickerPicker);
    gifBtn.addEventListener('click', toggleGifPicker);
    copyUrlBtn.addEventListener('click', copyUrlToClipboard);

    // Load initial emojis
    loadEmojis();
    loadStickers();
}

function joinChat() {
    const username = document.getElementById('usernameInput').value.trim();
    
    if (!username) {
        alert('Please enter a username');
        return;
    }

    currentUser = username;
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('chatContainer').style.display = 'flex';
    document.getElementById('messageInput').focus();
    
    // Announce user joined
    addSystemMessage(`${username} joined the chat`);
    
    // Simulate refresh check for new messages
    startMessagePolling();
}

function leaveChat() {
    if (confirm('Are you sure you want to leave?')) {
        addSystemMessage(`${currentUser} left the chat`);
        currentUser = null;
        document.getElementById('loginContainer').style.display = 'flex';
        document.getElementById('chatContainer').style.display = 'none';
        document.getElementById('usernameInput').value = '';
        document.getElementById('usernameInput').focus();
    }
}

function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message || !currentUser) return;

    const msgObj = {
        id: Date.now(),
        room: currentRoom,
        user: currentUser,
        text: message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'text'
    };

    addMessageToStorage(msgObj);
    displayMessage(msgObj, true);
    messageInput.value = '';
    messageInput.style.height = 'auto';
    messageInput.focus();
    scrollToBottom();
}

function displayMessage(msgObj, isOwn = false) {
    const container = document.getElementById('messagesContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isOwn ? 'own' : 'other'}`;
    
    let content = '';
    
    if (msgObj.type === 'emoji') {
        content = `<div class="message-content message-emoji">${msgObj.text}</div>`;
    } else if (msgObj.type === 'sticker') {
        content = `<div class="message-content"><img src="${msgObj.text}" class="message-sticker" alt="sticker"></div>`;
    } else if (msgObj.type === 'gif') {
        content = `<div class="message-content"><img src="${msgObj.text}" class="message-gif" alt="gif"></div>`;
    } else {
        content = `<div class="message-content">${escapeHtml(msgObj.text)}<div class="message-time">${msgObj.timestamp}</div></div>`;
    }
    
    messageDiv.innerHTML = content;
    container.appendChild(messageDiv);
}

function addMessageToStorage(msgObj) {
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!data[currentRoom]) {
        data[currentRoom] = [];
    }
    data[currentRoom].push(msgObj);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadMessages() {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const roomMessages = data[currentRoom] || [];
    
    roomMessages.forEach(msg => {
        if (msg.user !== currentUser) {
            displayMessage(msg, false);
        }
    });
}

function startMessagePolling() {
    setInterval(() => {
        if (!currentUser) return;
        
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const roomMessages = data[currentRoom] || [];
        const newMessages = roomMessages.filter(msg => 
            !allMessages.find(m => m.id === msg.id) && msg.user !== currentUser
        );
        
        newMessages.forEach(msg => {
            displayMessage(msg, false);
            scrollToBottom();
        });
        
        allMessages = roomMessages;
    }, 500);
}

function addSystemMessage(text) {
    const container = document.getElementById('messagesContainer');
    const systemMsg = document.createElement('div');
    systemMsg.style.cssText = 'text-align: center; color: #999; font-size: 12px; margin: 10px 0;';
    systemMsg.textContent = text;
    container.appendChild(systemMsg);
}

function scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    container.scrollTop = container.scrollHeight;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Emoji Picker
const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '☺️', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '😘', '😗', '😚', '😙', '🥰', '😋', '😛', '😜', '🤪', '😌', '😑', '😐', '😏', '😒', '🙁', '☹️', '🥺', '😬', '🤐', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🤥', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥊', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖'];

function loadEmojis() {
    const grid = document.getElementById('emojiGrid');
    emojis.forEach(emoji => {
        const btn = document.createElement('button');
        btn.className = 'emoji-item';
        btn.textContent = emoji;
        btn.onclick = () => sendEmoji(emoji);
        grid.appendChild(btn);
    });
}

function sendEmoji(emoji) {
    const msgObj = {
        id: Date.now(),
        room: currentRoom,
        user: currentUser,
        text: emoji,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'emoji'
    };
    
    addMessageToStorage(msgObj);
    displayMessage(msgObj, true);
    closeEmojiPicker();
    scrollToBottom();
}

function toggleEmojiPicker() {
    const picker = document.getElementById('emojiPicker');
    picker.style.display = picker.style.display === 'none' ? 'flex' : 'none';
    document.getElementById('stickerPicker').style.display = 'none';
    document.getElementById('gifPicker').style.display = 'none';
}

function closeEmojiPicker() {
    document.getElementById('emojiPicker').style.display = 'none';
}

// Sticker Picker
const stickers = [
    '👍', '👎', '👏', '🙌', '👐', '🤲', '🤝', '👊', '✊', '🤛', '🤜', '💪', '🦾', '🦿', '🦴', '🧠', '🦷', '🦴', '💋', '💌', '❤️', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '💚', '📱', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💽', '💾', '💿', '📀'
];

function loadStickers() {
    const grid = document.getElementById('stickerGrid');
    stickers.forEach(sticker => {
        const btn = document.createElement('button');
        btn.className = 'sticker-item';
        btn.textContent = sticker;
        btn.style.fontSize = '32px';
        btn.onclick = () => sendSticker(sticker);
        grid.appendChild(btn);
    });
}

function sendSticker(sticker) {
    const msgObj = {
        id: Date.now(),
        room: currentRoom,
        user: currentUser,
        text: sticker,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'sticker'
    };
    
    addMessageToStorage(msgObj);
    displayMessage(msgObj, true);
    closeStickerPicker();
    scrollToBottom();
}

function toggleStickerPicker() {
    const picker = document.getElementById('stickerPicker');
    picker.style.display = picker.style.display === 'none' ? 'flex' : 'none';
    document.getElementById('emojiPicker').style.display = 'none';
    document.getElementById('gifPicker').style.display = 'none';
}

function closeStickerPicker() {
    document.getElementById('stickerPicker').style.display = 'none';
}

// GIF Picker
const gifLibrary = [
    'https://media.giphy.com/media/xTiTnCrx1L5dKzJ2DW/giphy.gif',
    'https://media.giphy.com/media/gVoBC0SuaHStqLiiZe/giphy.gif',
    'https://media.giphy.com/media/jlylNnHpgJcUU/giphy.gif',
    'https://media.giphy.com/media/g9GWutsL2K8VTVJbA0/giphy.gif',
    'https://media.giphy.com/media/hvRJCLFzcasrng1FLj/giphy.gif',
    'https://media.giphy.com/media/WoWm8YzFQJg5ie4F27/giphy.gif'
];

function loadGifLibrary() {
    const grid = document.getElementById('gifGrid');
    grid.innerHTML = '';
    
    gifLibrary.forEach(gif => {
        const div = document.createElement('div');
        div.className = 'gif-item';
        const img = document.createElement('img');
        img.src = gif;
        img.alt = 'GIF';
        img.onclick = () => sendGif(gif);
        div.appendChild(img);
        grid.appendChild(div);
    });
}

function sendGif(gifUrl) {
    const msgObj = {
        id: Date.now(),
        room: currentRoom,
        user: currentUser,
        text: gifUrl,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'gif'
    };
    
    addMessageToStorage(msgObj);
    displayMessage(msgObj, true);
    closeGifPicker();
    scrollToBottom();
}

function toggleGifPicker() {
    const picker = document.getElementById('gifPicker');
    const isVisible = picker.style.display !== 'none';
    
    picker.style.display = isVisible ? 'none' : 'flex';
    document.getElementById('emojiPicker').style.display = 'none';
    document.getElementById('stickerPicker').style.display = 'none';
    
    if (!isVisible) {
        loadGifLibrary();
    }
}

function closeGifPicker() {
    document.getElementById('gifPicker').style.display = 'none';
}

// Copy URL to Clipboard
function copyUrlToClipboard() {
    const url = document.getElementById('chatUrl').textContent;
    navigator.clipboard.writeText(url).then(() => {
        showToast('URL copied to clipboard!');
    }).catch(() => {
        alert('Failed to copy URL');
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2000);
}

// Auto-close pickers when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.tool-btn') && !e.target.closest('.picker-container')) {
        document.getElementById('emojiPicker').style.display = 'none';
        document.getElementById('stickerPicker').style.display = 'none';
        document.getElementById('gifPicker').style.display = 'none';
    }
});

// Adjust textarea height
document.getElementById('messageInput')?.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 100) + 'px';
});